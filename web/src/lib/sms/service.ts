import "server-only";

import { prisma } from "@/lib/db";
import { getSettings, smsPasswordPlain, type AppSettings } from "@/lib/settings";
import {
  buildSmsRequest,
  parseAsmxResponse,
  parseConsoleResponse,
  parseRestResponse,
  redactSmsText,
  normalizePhone,
  type SmsMode,
  type SmsTransport
} from "@/lib/sms/melipayamak";

export type SendSmsInput = {
  to: string;
  text: string;
  kind?: "otp" | "system" | "test" | "broadcast";
  userId?: string | null;
  /** ارسال تست باید حتی وقتی سرویس خاموش است کار کند */
  ignoreEnabled?: boolean;
  /** ارسال الگو: مقدار متغیر پیام به جای متن کامل (برای OTP) */
  patternValue?: boolean;
};

export type SendSmsResult = { sent: boolean; status: string; providerId: string; error: string };

async function sendOnce(settings: AppSettings, to: string, text: string, kind: string) {
  const transport = settings.smsTransport as SmsTransport;
  // مسیر ارسال را از روی نوع پیام انتخاب کن، نه فقط وجود bodyId:
  //  - otp + bodyId → الگوی تأییدشده (ارزان‌ترین و مطمئن‌ترین راه برای کد ورود)
  //  - otp بدون bodyId → SendOtp با «کد» عددی
  //  - بقیه → متن کامل
  const isOtp = kind === "otp";
  const usePattern = Boolean(settings.smsBodyId && isOtp);
  const mode: SmsMode = usePattern ? "pattern" : isOtp ? "otp" : "text";
  // در حالت الگو فقط «مقدار متغیر» می‌رود (متن در پنل است)، پس برای OTP همان کد کافی است
  const digits = text.replace(/\D/g, "");
  const payload = usePattern
    ? digits.length >= 4 && digits.length <= 8
      ? digits
      : text
    : text;

  const request = buildSmsRequest({
    transport,
    baseUrl: settings.smsBaseUrl,
    username: settings.smsUsername,
    password: smsPasswordPlain(settings),
    from: settings.smsFrom,
    to,
    text: payload,
    bodyId: mode === "pattern" ? settings.smsBodyId : "",
    apiKey: smsPasswordPlain(settings),
    mode
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(request.url, {
      method: "POST",
      headers: { "Content-Type": request.contentType },
      body: request.body,
      signal: controller.signal,
      cache: "no-store"
    });
    const body = await response.text();
    if (transport === "console") return parseConsoleResponse(body);
    if (transport === "rest") return parseRestResponse(body);
    return parseAsmxResponse(body);
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError" ? "پاسخ سرویس پیامک در زمان مجاز نرسید" : "اتصال به سرویس پیامک برقرار نشد";
    return { ok: false, providerId: "", error: message };
  } finally {
    clearTimeout(timer);
  }
}

/** تک نقطه‌ی ارسال پیام: تنظیمات، نرمال‌سازی شماره، آداپتور، لاگ. همه‌ی قابلیت‌ها از همین‌جا می‌گذرند. */
export async function sendSms(input: SendSmsInput): Promise<SendSmsResult> {
  const settings = await getSettings();
  const to = normalizePhone(input.to);
  const kind = input.kind || "system";
  const loggedText = redactSmsText(input.text, kind);

  if (!to) {
    await writeLog({ phone: String(input.to || ""), text: loggedText, kind, status: "failed", error: "شماره‌ی گیرنده معتبر نیست", userId: input.userId });
    return { sent: false, status: "failed", providerId: "", error: "شماره‌ی گیرنده معتبر نیست" };
  }

  if (settings.smsDevMode && (process.env.NODE_ENV !== "production" || process.env.SMS_ALLOW_DEV === "1")) {
    // حالت توسعه: بدون تماس شبکه، کد در ردیف لاگ (transport=dev) می‌ماند تا جریان کامل تست شود
    await writeLog({ phone: to, text: input.text, kind, status: "dev", transport: "dev", providerId: "dev", error: "", userId: input.userId, keepPlain: true });
    return { sent: true, status: "dev", providerId: "dev", error: "" };
  }

  if (!input.ignoreEnabled && !settings.smsEnabled) {
    await writeLog({ phone: to, text: loggedText, kind, status: "skipped", error: "سرویس پیامک در تنظیمات فعال نیست", userId: input.userId });
    return { sent: false, status: "skipped", providerId: "", error: "سرویس پیامک در تنظیمات فعال نیست" };
  }

  const result = await sendOnce(settings, to, input.text, kind);
  await writeLog({
    phone: to,
    text: loggedText,
    kind,
    status: result.ok ? "sent" : "failed",
    transport: settings.smsTransport,
    providerId: result.providerId,
    error: result.ok ? "" : result.error,
    userId: input.userId
  });
  return {
    sent: result.ok,
    status: result.ok ? "sent" : "failed",
    providerId: result.providerId,
    error: result.error
  };
}

async function writeLog(input: {
  phone: string;
  text: string;
  kind: string;
  status: string;
  transport?: string;
  providerId?: string;
  error?: string;
  userId?: string | null;
  keepPlain?: boolean;
}) {
  try {
    await prisma.smsLog.create({
      data: {
        phone: input.phone,
        text: input.text.slice(0, 1200),
        kind: input.kind,
        status: input.status,
        transport: input.transport || "",
        providerId: input.providerId || "",
        error: (input.error || "").slice(0, 400),
        userId: input.userId || null
      }
    });
  } catch {
    // لاگ نباید جریان اصلی را بشکند
  }
}

export function otpMessage(code: string, ttlSeconds: number, siteName: string): string {
  const minutes = Math.max(1, Math.round(ttlSeconds / 60));
  return `کد ورود شما به ${siteName}: ${code}\nاین کد ${minutes} دقیقه اعتبار دارد.`;
}
