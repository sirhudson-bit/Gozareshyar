"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { saveSettings, getSettings, smsPasswordPlain, aiKeyPlain, type AppSettings } from "@/lib/settings";
import { encryptSecret } from "@/lib/crypto";
import { normalizePhone } from "@/lib/sms/melipayamak";
import { sendSms } from "@/lib/sms/service";
import { buildSmsRequest, familyBaseUrl, parseAsmxResponse, parseConsoleResponse, parseRestResponse, resolveSmsUrl } from "@/lib/sms/melipayamak";
import { hashPassword, validatePassword } from "@/lib/password";
import { revokeAllSessions } from "@/lib/auth/session";
import { sanitizeWorkspace } from "@/lib/workspace";

export type AdminResult<T = undefined> = { ok: boolean; message?: string; data?: T };

async function requireAdminAction(): Promise<{ ok: true; userId: string } | { ok: false; message: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده." };
  if (user.role !== "ADMIN") return { ok: false, message: "دسترسی مدیر لازم است." };
  return { ok: true, userId: user.id };
}

async function audit(actorId: string, action: string, meta?: Record<string, unknown>) {
  await prisma.auditLog.create({
    data: { actorId, action, meta: (meta || {}) as object, ip: "" }
  });
}

/* ------------------------------ پیامک ------------------------------ */

const smsSchema = z.object({
  siteName: z.string().min(2).max(60),
  siteTagline: z.string().max(120),
  supportPhone: z.string().max(30),
  smsEnabled: z.boolean(),
  smsTransport: z.enum(["console", "rest", "asmx"]),
  smsUsername: z.string().max(120),
  smsFrom: z.string().max(30),
  smsBaseUrl: z.string().max(300),
  smsBodyId: z.string().max(60),
  smsDevMode: z.boolean()
});

export async function saveSmsSettings(formData: FormData): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsed = smsSchema.safeParse({
    siteName: String(formData.get("siteName") || ""),
    siteTagline: String(formData.get("siteTagline") || ""),
    supportPhone: String(formData.get("supportPhone") || ""),
    smsEnabled: formData.get("smsEnabled") === "on",
    smsTransport: String(formData.get("smsTransport") || "asmx"),
    smsUsername: String(formData.get("smsUsername") || ""),
    smsFrom: String(formData.get("smsFrom") || ""),
    smsBaseUrl: String(formData.get("smsBaseUrl") || ""),
    smsBodyId: String(formData.get("smsBodyId") || ""),
    smsDevMode: formData.get("smsDevMode") === "on"
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const password = String(formData.get("smsPassword") || "");
  const patch: Partial<AppSettings> = { ...parsed.data };
  if (password) patch.smsPasswordEnc = encryptSecret(password);

  await saveSettings(patch);
  await audit(guard.userId, "settings.sms.save", { transport: parsed.data.smsTransport });
  revalidatePath("/admin/settings");
  return { ok: true, message: "تنظیمات پیامک ذخیره شد." };
}

export async function saveAiSettings(formData: FormData): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  const aiTrialDays = Number(formData.get("aiTrialDays") || 3);
  const patch: Partial<AppSettings> = {
    aiEnabled: formData.get("aiEnabled") === "on",
    aiUrl: String(formData.get("aiUrl") || "https://api.openai.com/v1"),
    aiModel: String(formData.get("aiModel") || "gpt-5-mini"),
    aiTrialDays: Number.isFinite(aiTrialDays) ? Math.max(0, Math.min(60, aiTrialDays)) : 3
  };
  const key = String(formData.get("aiKey") || "");
  if (key) patch.aiKeyEnc = encryptSecret(key);
  await saveSettings(patch);
  await audit(guard.userId, "settings.ai.save");
  revalidatePath("/admin/settings");
  return { ok: true, message: "تنظیمات هوش مصنوعی ذخیره شد." };
}

export async function saveDonationSettings(formData: FormData): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  const amounts = String(formData.get("donationQuickAmounts") || "")
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value > 0)
    .slice(0, 6)
    .join(",");

  await saveSettings({
    donationEnabled: formData.get("donationEnabled") === "on",
    donationTitle: String(formData.get("donationTitle") || "برای من قهوه بخر").slice(0, 60),
    donationText: String(formData.get("donationText") || "").slice(0, 400),
    donationUrl: String(formData.get("donationUrl") || "").slice(0, 400),
    donationCardNumber: String(formData.get("donationCardNumber") || "").replace(/[^\d]/g, "").slice(0, 20),
    donationCardHolder: String(formData.get("donationCardHolder") || "").slice(0, 80),
    donationQuickAmounts: amounts || "50000,100000,200000"
  });
  await audit(guard.userId, "settings.donation.save");
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true, message: "تنظیمات حمایت مالی ذخیره شد." };
}

export async function saveGeneralSettings(formData: FormData): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  await saveSettings({
    siteName: String(formData.get("siteName") || "گزارش‌یار").slice(0, 60),
    siteTagline: String(formData.get("siteTagline") || "").slice(0, 120),
    supportPhone: String(formData.get("supportPhone") || "").slice(0, 30),
    otpTtlSeconds: Math.max(60, Math.min(600, Number(formData.get("otpTtlSeconds") || 120))),
    broadcastEnabled: formData.get("broadcastEnabled") === "on"
  });
  await audit(guard.userId, "settings.general.save");
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true, message: "تنظیمات عمومی ذخیره شد." };
}

export async function sendTestSms(formData: FormData): Promise<AdminResult<{ status: string }>> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  const phone = normalizePhone(String(formData.get("phone") || ""));
  if (!phone) return { ok: false, message: "شماره‌ی گیرنده معتبر نیست." };

  const result = await sendSms({
    to: phone,
    text: "پیام آزمایشی گزارش‌یار. اگر این پیام رسید، اتصال پنل پیامک درست است.",
    kind: "test",
    ignoreEnabled: true
  });
  await audit(guard.userId, "sms.test", { phone, status: result.status });
  revalidatePath("/admin/settings");
  if (result.sent) {
    return { ok: true, message: `پیام آزمایشی ارسال شد (${result.status === "dev" ? "حالت توسعه" : "شناسه: " + result.providerId}).` };
  }
  return { ok: false, message: result.error || "ارسال آزمایشی انجام نشد." };
}

export type DiagnosticsStep = { key: string; label: string; ok: boolean | null; detail: string };

export async function runSmsDiagnostics(): Promise<AdminResult<{ steps: DiagnosticsStep[] }>> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };

  const settings = await getSettings();
  const steps: DiagnosticsStep[] = [];
  const password = smsPasswordPlain(settings);

  steps.push({
    key: "config",
    label: "پیکربندی",
    ok: Boolean(settings.smsUsername && password && settings.smsFrom),
    detail: settings.smsUsername ? (password ? `کاربر: ${settings.smsUsername} · خط: ${settings.smsFrom}` : "رمز وب‌سرویس تنظیم نشده") : "نام کاربری تنظیم نشده"
  });
  steps.push({ key: "transport", label: "نوع اتصال", ok: true, detail: settings.smsTransport.toUpperCase() });

  let url = "";
  try {
    const operation = settings.smsTransport === "asmx" ? "SendOtp" : settings.smsBodyId ? "BaseServiceNumber" : "SendSMS";
    url = resolveSmsUrl(familyBaseUrl(settings.smsBaseUrl, settings.smsTransport), operation as "SendOtp" | "SendSMS" | "BaseServiceNumber");
    steps.push({ key: "url", label: "نشانی وب‌سرویس", ok: /^https:\/\//.test(url), detail: url });
  } catch {
    steps.push({ key: "url", label: "نشانی وب‌سرویس", ok: false, detail: "نشانی قابل ساخت نیست" });
  }

  if (settings.smsDevMode) {
    steps.push({ key: "dev", label: "حالت توسعه", ok: true, detail: "ارسال واقعی انجام نمی‌شود؛ کد در لاگ تحویل ثبت می‌شود." });
  } else if (url) {
    const request = buildSmsRequest({
      transport: settings.smsTransport,
      baseUrl: settings.smsBaseUrl,
      username: settings.smsUsername,
      password,
      from: settings.smsFrom,
      to: normalizePhone(settings.supportPhone) || "09120000000",
      text: "123456",
      bodyId: settings.smsBodyId,
      apiKey: password
    });
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(request.url, {
        method: "POST",
        headers: { "Content-Type": request.contentType },
        body: request.body,
        signal: controller.signal,
        cache: "no-store"
      });
      const body = await response.text();
      clearTimeout(timer);
      steps.push({ key: "reach", label: "پاسخ سرویس", ok: response.ok, detail: `HTTP ${response.status}` });
      const parsed =
        settings.smsTransport === "console"
          ? parseConsoleResponse(body)
          : settings.smsTransport === "rest"
            ? parseRestResponse(body)
            : parseAsmxResponse(body);
      steps.push({
        key: "auth",
        label: "اعتبارسنجی و پذیرش",
        ok: parsed.ok,
        detail: parsed.ok ? `پذیرفته شد (شناسه ${parsed.providerId})` : parsed.error
      });
    } catch {
      steps.push({ key: "reach", label: "پاسخ سرویس", ok: false, detail: "اتصال برقرار نشد یا در زمان مجاز پاسخ نداد" });
    }
  }

  await audit(guard.userId, "sms.diagnostics", { steps: steps.map((step) => ({ key: step.key, ok: step.ok })) });
  revalidatePath("/admin/settings");
  return { ok: true, data: { steps } };
}

/* ------------------------------ کاربران ------------------------------ */

export async function setUserActive(userId: string, active: boolean): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  await prisma.user.update({ where: { id: userId }, data: { isActive: active } });
  if (!active) await revokeAllSessions(userId);
  await audit(guard.userId, active ? "user.activate" : "user.suspend", { userId });
  revalidatePath("/admin/users");
  return { ok: true, message: active ? "حساب فعال شد." : "حساب تعلیق شد." };
}

export async function setUserRole(userId: string, role: "USER" | "ADMIN"): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  if (userId === guard.userId && role === "USER") return { ok: false, message: "نقش خودت را نمی‌توانی حذف کنی." };
  await prisma.user.update({ where: { id: userId }, data: { role } });
  await audit(guard.userId, "user.role", { userId, role });
  revalidatePath("/admin/users");
  return { ok: true, message: "نقش تغییر کرد." };
}

export async function grantAiAccess(userId: string, days: number): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) return { ok: false, message: "کاربر پیدا نشد." };
  const base = current.aiAccessUntil && current.aiAccessUntil > new Date() ? current.aiAccessUntil : new Date();
  const until = new Date(base.getTime() + Math.max(1, days) * 24 * 60 * 60 * 1000);
  await prisma.user.update({
    where: { id: userId },
    data: { aiAccessUntil: until, aiBlocked: false, aiTrialStartedAt: current.aiTrialStartedAt ?? new Date() }
  });
  await audit(guard.userId, "user.ai.grant", { userId, days });
  revalidatePath("/admin/users");
  return { ok: true, message: `${days} روز دسترسی هوش مصنوعی اضافه شد.` };
}

export async function blockAiAccess(userId: string, blocked: boolean): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  await prisma.user.update({ where: { id: userId }, data: { aiBlocked: blocked } });
  await audit(guard.userId, blocked ? "user.ai.block" : "user.ai.unblock", { userId });
  revalidatePath("/admin/users");
  return { ok: true, message: blocked ? "دسترسی هوش مصنوعی بسته شد." : "دسترسی هوش مصنوعی باز شد." };
}

export async function adminResetPassword(userId: string, password: string): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const check = validatePassword(password);
  if (!check.ok) return { ok: false, message: check.message };
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } });
  await revokeAllSessions(userId);
  await audit(guard.userId, "user.password.reset", { userId });
  revalidatePath("/admin/users");
  return { ok: true, message: "رمز کاربر تغییر کرد و نشست‌هایش بسته شد." };
}

export async function createUserAction(formData: FormData): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const phone = normalizePhone(String(formData.get("phone") || ""));
  if (!phone) return { ok: false, message: "شماره‌ی موبایل معتبر نیست." };
  const name = String(formData.get("name") || "").trim().slice(0, 80);
  const role = formData.get("role") === "ADMIN" ? "ADMIN" : "USER";
  const aiDays = Number(formData.get("aiDays") || 0);

  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) return { ok: false, message: "این شماره قبلاً ثبت شده است." };

  const user = await prisma.user.create({
    data: {
      phone,
      name,
      role,
      phoneVerifiedAt: new Date(),
      aiTrialStartedAt: new Date(),
      aiAccessUntil: aiDays > 0 ? new Date(Date.now() + aiDays * 24 * 60 * 60 * 1000) : null
    }
  });
  await prisma.workspace.create({ data: { userId: user.id, data: sanitizeWorkspace({}) as unknown as object } });
  await audit(guard.userId, "user.create", { userId: user.id, role });
  revalidatePath("/admin/users");
  return { ok: true, message: "کاربر ساخته شد." };
}

export async function deleteUserAction(userId: string): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  if (userId === guard.userId) return { ok: false, message: "حساب خودت را نمی‌توانی حذف کنی." };
  await prisma.user.delete({ where: { id: userId } });
  await audit(guard.userId, "user.delete", { userId });
  revalidatePath("/admin/users");
  return { ok: true, message: "کاربر حذف شد." };
}

/* ------------------------------ پیام همگانی ------------------------------ */

export async function broadcastSms(formData: FormData): Promise<AdminResult<{ sent: number; failed: number; skipped: number }>> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const text = String(formData.get("text") || "").trim();
  if (text.length < 5) return { ok: false, message: "متن پیام کوتاه است." };
  const audience = String(formData.get("audience") || "all");

  const users = await prisma.user.findMany({
    where: { isActive: true, ...(audience === "trial" ? { aiAccessUntil: { gt: new Date() } } : {}) },
    select: { id: true, phone: true },
    take: 200
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const queue = [...users];
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const user = queue.shift();
      if (!user) break;
      const result = await sendSms({ to: user.phone, text, kind: "broadcast", userId: user.id });
      if (result.sent) sent += 1;
      else if (result.status === "skipped") skipped += 1;
      else failed += 1;
    }
  });
  await Promise.all(workers);

  await audit(guard.userId, "sms.broadcast", { sent, failed, skipped, audience, length: users.length });
  revalidatePath("/admin/sms");
  return { ok: true, message: `ارسال شد: ${sent} · ناموفق: ${failed} · ردشده: ${skipped}`, data: { sent, failed, skipped } };
}

export async function clearOtpCodes(): Promise<AdminResult> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const result = await prisma.otpCode.deleteMany({});
  await audit(guard.userId, "otp.clear", { count: result.count });
  revalidatePath("/admin/sms");
  return { ok: true, message: `${result.count} کد پاک شد.` };
}

export async function adminAiInfo(): Promise<AdminResult<{ hasKey: boolean; passwordSet: boolean }>> {
  const guard = await requireAdminAction();
  if (!guard.ok) return { ok: false, message: guard.message };
  const settings = await getSettings();
  return { ok: true, data: { hasKey: Boolean(aiKeyPlain(settings)), passwordSet: Boolean(smsPasswordPlain(settings)) } };
}
