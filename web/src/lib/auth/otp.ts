import "server-only";

import { prisma } from "@/lib/db";
import { hmac, randomOtp, randomToken, safeEqual, sha256 } from "@/lib/crypto";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/sms/melipayamak";
import { otpMessage, sendSms } from "@/lib/sms/service";
import { createSession, revokeAllSessions } from "@/lib/auth/session";
import type { OtpPurpose } from "@prisma/client";

export const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_WINDOW_MINUTES = 10;
const OTP_MAX_PER_WINDOW = 5;

export type OtpRequestResult = {
  ok: boolean;
  /** پیام همیشه یکسان است تا وجود حساب لو نرود */
  message: string;
  ttl: number;
  /** فقط در حالت توسعه پر می‌شود و کاربرد تست دارد */
  devCode?: string;
  retryAfter?: number;
};

function otpHash(phone: string, purpose: OtpPurpose, code: string): string {
  return hmac(`${phone}|${purpose}|${code}`, "otp");
}

export function genericOtpMessage(): string {
  return "اگر این شماره در سامانه ثبت شده باشد، کد تأیید برایش پیامک شد.";
}

/** درخواست کد — برای هر شماره (ثبت‌نام و ورود هر دو) و بدون لو دادن وجود حساب. */
export async function requestOtp(rawPhone: string, purpose: OtpPurpose, ip: string): Promise<OtpRequestResult> {
  const settings = await getSettings();
  const ttl = settings.otpTtlSeconds;
  const phone = normalizePhone(rawPhone);
  const base = { ttl, message: genericOtpMessage() };

  if (!phone) {
    return { ok: false, ...base, message: "شماره‌ی موبایل معتبر نیست؛ نمونه: ۰۹۱۲۳۴۵۶۷۸۹" };
  }

  const windowStart = new Date(Date.now() - OTP_WINDOW_MINUTES * 60 * 1000);
  const recent = await prisma.otpCode.findMany({
    where: { phone, createdAt: { gte: windowStart } },
    orderBy: { createdAt: "desc" },
    take: 10
  });

  const last = recent[0];
  if (last) {
    const elapsed = (Date.now() - last.createdAt.getTime()) / 1000;
    if (elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
      return { ok: false, ...base, retryAfter: Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsed), message: "کد قبلی هنوز معتبر است؛ برای ارسال دوباره کمی صبر کن." };
    }
  }
  if (recent.length >= OTP_MAX_PER_WINDOW) {
    return { ok: false, ...base, message: "درخواست‌های اخیر زیاد بوده؛ چند دقیقه بعد دوباره تلاش کن." };
  }

  // کدهای مصرف‌نشده‌ی قبلی باطل می‌شوند
  await prisma.otpCode.updateMany({
    where: { phone, purpose, consumedAt: null },
    data: { consumedAt: new Date() }
  });

  const code = randomOtp();
  const expiresAt = new Date(Date.now() + ttl * 1000);
  const record = await prisma.otpCode.create({
    data: { phone, purpose, codeHash: otpHash(phone, purpose, code), expiresAt, ip }
  });

  const sms = await sendSms({
    to: phone,
    text: otpMessage(code, ttl, settings.siteName),
    kind: "otp",
    patternValue: true
  });

  if (sms.status === "dev") {
    return { ok: true, ...base, devCode: code };
  }
  if (!sms.sent) {
    // رکورد باطل می‌شود تا کد ناموفق قابل استفاده نماند
    await prisma.otpCode.update({ where: { id: record.id }, data: { consumedAt: new Date(), attempts: OTP_MAX_ATTEMPTS } });
    return { ok: false, ...base, message: genericOtpMessage() };
  }
  return { ok: true, ...base };
}

export type VerifyResult =
  | { ok: true; userId: string; isNewUser: boolean }
  | { ok: false; message: string };

const GENERIC_FAIL = "کد وارد‌شده معتبر نیست یا منقضی شده است.";

/**
 * بررسی کد. شرط consumedAt: null به‌صورت updateMany انجام می‌شود تا دو تأیید هم‌زمان
 * نتوانند هر دو موفق شوند.
 */
export async function verifyOtp(
  rawPhone: string,
  purpose: OtpPurpose,
  rawCode: string,
  meta: { name?: string; ip?: string; userAgent?: string }
): Promise<VerifyResult> {
  const phone = normalizePhone(rawPhone);
  const code = String(rawCode || "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "");
  if (!phone || code.length !== 6) return { ok: false, message: GENERIC_FAIL };

  const settings = await getSettings();
  const row = await prisma.otpCode.findFirst({
    where: { phone, purpose, consumedAt: null },
    orderBy: { createdAt: "desc" }
  });
  if (!row) return { ok: false, message: GENERIC_FAIL };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, message: GENERIC_FAIL };
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, message: GENERIC_FAIL };

  if (!safeEqual(row.codeHash, otpHash(phone, purpose, code))) {
    const attempts = row.attempts + 1;
    await prisma.otpCode.update({
      where: { id: row.id },
      data: attempts >= OTP_MAX_ATTEMPTS ? { attempts, consumedAt: new Date() } : { attempts }
    });
    return { ok: false, message: GENERIC_FAIL };
  }

  // مصرف اتمیک: اولین برنده
  const consumed = await prisma.otpCode.updateMany({
    where: { id: row.id, consumedAt: null },
    data: { consumedAt: new Date() }
  });
  if (consumed.count === 0) return { ok: false, message: GENERIC_FAIL };

  let user = await prisma.user.findUnique({ where: { phone } });
  let isNewUser = false;

  if (!user) {
    user = await prisma.user.create({
      data: {
        phone,
        name: String(meta.name || "").trim().slice(0, 80),
        phoneVerifiedAt: new Date(),
        aiTrialStartedAt: new Date(),
        aiAccessUntil: new Date(Date.now() + settings.aiTrialDays * 24 * 60 * 60 * 1000)
      }
    });
    isNewUser = true;
  } else {
    if (!user.isActive) return { ok: false, message: "این حساب غیرفعال شده است. با پشتیبانی تماس بگیر." };
    const patch: Record<string, unknown> = { phoneVerifiedAt: user.phoneVerifiedAt ?? new Date() };
    if (meta.name && !user.name) patch.name = String(meta.name).trim().slice(0, 80);
    if (!user.aiTrialStartedAt && !user.aiAccessUntil) {
      patch.aiTrialStartedAt = new Date();
      patch.aiAccessUntil = new Date(Date.now() + settings.aiTrialDays * 24 * 60 * 60 * 1000);
    }
    user = await prisma.user.update({ where: { id: user.id }, data: patch });
  }

  await createSession(user.id, meta.ip, meta.userAgent);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { ok: true, userId: user.id, isNewUser };
}

/** ورود با رمز اختیاری — برای کاربرانی که رمز گذاشته‌اند */
export async function verifyPasswordLogin(
  rawPhone: string,
  password: string,
  meta: { ip?: string; userAgent?: string }
): Promise<VerifyResult> {
  const phone = normalizePhone(rawPhone);
  if (!phone || !password) return { ok: false, message: "شماره یا رمز عبور درست نیست." };
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || !user.passwordHash) return { ok: false, message: "شماره یا رمز عبور درست نیست." };
  if (!user.isActive) return { ok: false, message: "این حساب غیرفعال شده است." };
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { ok: false, message: "شماره یا رمز عبور درست نیست." };
  await createSession(user.id, meta.ip, meta.userAgent);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { ok: true, userId: user.id, isNewUser: false };
}

export async function setUserPassword(userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } });
  await revokeAllSessions(userId);
}

/** بازیابی «رمز» با کد: همان verifier، و بعد ابطال همه‌ی نشست‌ها. */
export async function resetPasswordWithOtp(rawPhone: string, code: string, newPassword: string): Promise<VerifyResult> {
  const phone = normalizePhone(rawPhone);
  const user = phone ? await prisma.user.findUnique({ where: { phone } }) : null;
  if (!user) return { ok: false, message: GENERIC_FAIL };
  const verified = await verifyOtp(phone, "RESET", code, {});
  if (!verified.ok) return verified;
  await setUserPassword(user.id, newPassword);
  // verifyOtp یک نشست ساخته بود؛ همان هم باطل می‌شود (حذف کامل)
  await revokeAllSessions(user.id);
  return { ok: true, userId: user.id, isNewUser: false };
}

export function tokenHash(token: string): string {
  return sha256(token);
}

export function newSessionToken(): string {
  return randomToken(32);
}

export function sessionExpiry(days = 30): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}
