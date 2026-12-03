"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clientMeta } from "@/lib/auth/session";
import { requestOtp, verifyOtp, verifyPasswordLogin, setUserPassword, resetPasswordWithOtp } from "@/lib/auth/otp";
import { validatePassword } from "@/lib/password";
import { isValidPhone, normalizePhone } from "@/lib/sms/melipayamak";
import { destroySession, getCurrentUser } from "@/lib/auth/session";

export type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  data?: T;
};

const phoneSchema = z
  .string()
  .transform((value) => normalizePhone(value))
  .refine((value) => value.length === 11, "شماره‌ی موبایل معتبر نیست؛ نمونه: ۰۹۱۲۳۴۵۶۷۸۹");

const codeSchema = z
  .string()
  .transform((value) =>
    String(value || "")
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/\D/g, "")
  )
  .refine((value) => value.length === 6, "کد تأیید باید ۶ رقم باشد");

export async function requestLoginCode(formData: FormData): Promise<ActionResult<{ ttl: number; devCode?: string }>> {
  const parsed = phoneSchema.safeParse(String(formData.get("phone") || ""));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const purpose = formData.get("purpose") === "RESET" ? "RESET" : "LOGIN";
  const meta = await clientMeta();
  const result = await requestOtp(parsed.data, purpose, meta.ip);
  if (!result.ok) {
    if (result.retryAfter) {
      return { ok: false, message: result.message, data: { ttl: result.ttl } };
    }
    return { ok: false, message: result.message };
  }
  return { ok: true, message: result.message, data: { ttl: result.ttl, devCode: result.devCode } };
}

export async function verifyLoginCode(formData: FormData): Promise<ActionResult<{ next: string; isNewUser: boolean }>> {
  const phone = phoneSchema.safeParse(String(formData.get("phone") || ""));
  const code = codeSchema.safeParse(String(formData.get("code") || ""));
  if (!phone.success) return { ok: false, message: phone.error.issues[0].message };
  if (!code.success) return { ok: false, message: code.error.issues[0].message };
  const purpose = formData.get("purpose") === "RESET" ? "RESET" : "LOGIN";
  const meta = await clientMeta();
  const result = await verifyOtp(phone.data, purpose, code.data, { ip: meta.ip, userAgent: meta.userAgent });
  if (!result.ok) return { ok: false, message: result.message };

  const user = await prisma.user.findUnique({ where: { id: result.userId } });
  const next = safeNext(String(formData.get("next") || ""));
  return {
    ok: true,
    data: { next: user?.role === "ADMIN" && next === "/dashboard" ? "/admin" : next, isNewUser: result.isNewUser }
  };
}

export async function loginWithPassword(formData: FormData): Promise<ActionResult<{ next: string }>> {
  const phone = phoneSchema.safeParse(String(formData.get("phone") || ""));
  const password = String(formData.get("password") || "");
  if (!phone.success) return { ok: false, message: phone.error.issues[0].message };
  if (!password) return { ok: false, message: "رمز عبور را وارد کن." };
  const meta = await clientMeta();
  const result = await verifyPasswordLogin(phone.data, password, { ip: meta.ip, userAgent: meta.userAgent });
  if (!result.ok) return { ok: false, message: result.message };
  const user = await prisma.user.findUnique({ where: { id: result.userId } });
  const next = safeNext(String(formData.get("next") || ""));
  return { ok: true, data: { next: user?.role === "ADMIN" && next === "/dashboard" ? "/admin" : next } };
}

export async function resetPasswordAction(
  formData: FormData
): Promise<ActionResult<{ phone: string }>> {
  const phone = phoneSchema.safeParse(String(formData.get("phone") || ""));
  const code = codeSchema.safeParse(String(formData.get("code") || ""));
  const password = String(formData.get("password") || "");
  if (!phone.success) return { ok: false, message: phone.error.issues[0].message };
  if (!code.success) return { ok: false, message: code.error.issues[0].message };
  const check = validatePassword(password);
  if (!check.ok) return { ok: false, message: check.message };

  const result = await resetPasswordWithOtp(phone.data, code.data, password);
  if (!result.ok) return { ok: false, message: result.message };
  return { ok: true, message: "رمز عبور تازه ثبت شد. حالا با کد یا رمز وارد شو.", data: { phone: phone.data } };
}

export async function setPasswordAction(formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده؛ دوباره وارد شو." };
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password !== confirm) return { ok: false, message: "رمز و تکرار آن یکسان نیستند." };
  const check = validatePassword(password);
  if (!check.ok) return { ok: false, message: check.message };
  await setUserPassword(user.id, password);
  return { ok: true, message: "رمز عبور ثبت شد. برای امنیت، نشست‌های دیگر بسته شدند." };
}

export async function removePasswordAction(): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده؛ دوباره وارد شو." };
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: null } });
  return { ok: true, message: "رمز حذف شد؛ از این پس فقط با کد پیامکی وارد می‌شوی." };
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult<{ name: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده؛ دوباره وارد شو." };
  const name = String(formData.get("name") || "").trim();
  if (name.length > 80) return { ok: false, message: "نام نمی‌تواند بیش از ۸۰ نویسه باشد." };
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  return { ok: true, message: "پروفایل به‌روزرسانی شد.", data: { name } };
}

function safeNext(value: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}
