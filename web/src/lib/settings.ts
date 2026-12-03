
import { prisma } from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

export type SmsTransport = "console" | "rest" | "asmx";

export type AppSettings = {
  siteName: string;
  siteTagline: string;
  supportPhone: string;
  smsEnabled: boolean;
  smsTransport: SmsTransport;
  smsUsername: string;
  smsPasswordEnc: string;
  smsFrom: string;
  smsBaseUrl: string;
  smsBodyId: string;
  smsDevMode: boolean;
  aiEnabled: boolean;
  aiUrl: string;
  aiModel: string;
  aiKeyEnc: string;
  aiTrialDays: number;
  donationEnabled: boolean;
  donationTitle: string;
  donationText: string;
  donationUrl: string;
  donationCardNumber: string;
  donationCardHolder: string;
  donationQuickAmounts: string;
  otpTtlSeconds: number;
  broadcastEnabled: boolean;
  /** فونت بارگذاری‌شده از پنل مدیریت؛ خالی یعنی فونت پیش‌فرض */
  brandFontAssetKey: string;
  brandFontName: string;
  /** Groq / GapGPT / هر ارائه‌دهندهٔ سازگار با OpenAI */
  aiProvider: string;
};

export const DEFAULT_SETTINGS: AppSettings = {
  siteName: "گزارش‌یار",
  siteTagline: "تسک‌ها را بریز، گزارش تمیز تحویل بگیر.",
  supportPhone: "",
  smsEnabled: false,
  smsTransport: "asmx",
  smsUsername: "",
  smsPasswordEnc: "",
  smsFrom: "50004000",
  smsBaseUrl: "https://api.payamak-panel.com/api/SendSMS",
  smsBodyId: "",
  smsDevMode: false,
  aiEnabled: true,
  aiProvider: "gapgpt",
  aiUrl: process.env.AI_URL || "https://api.gapgpt.ir/v1",
  aiModel: process.env.AI_MODEL || "gapgpt-deepseek-v4.1-flash",
  aiKeyEnc: process.env.AI_KEY ? encryptSecret(process.env.AI_KEY) : "",
  aiTrialDays: Number(process.env.AI_TRIAL_DAYS || 3),
  donationEnabled: true,
  donationTitle: "برای من قهوه بخر",
  donationText: "گزارش‌یار رایگان است و رایگان می‌ماند. اگر برایت مفید بود، با یک قهوه از ادامه‌ی توسعه‌اش حمایت کن.",
  donationUrl: "",
  donationCardNumber: "",
  donationCardHolder: "",
  donationQuickAmounts: "50000,100000,200000",
  otpTtlSeconds: 120,
  broadcastEnabled: true,
  brandFontAssetKey: "",
  brandFontName: ""
};

const SETTINGS_KEY = "app";

function coerce(raw: unknown): AppSettings {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: AppSettings = { ...DEFAULT_SETTINGS };
  (Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]).forEach((key) => {
    const incoming = value[key];
    if (incoming == null) return;
    const fallback = DEFAULT_SETTINGS[key];
    if (typeof fallback === "number") {
      const n = Number(incoming);
      (out[key] as number) = Number.isFinite(n) ? n : (fallback as number);
    } else if (typeof fallback === "boolean") {
      (out[key] as boolean) = Boolean(incoming);
    } else {
      (out[key] as string) = String(incoming);
    }
  });
  if (!["console", "rest", "asmx"].includes(out.smsTransport)) out.smsTransport = "asmx";
  out.aiTrialDays = Math.max(0, Math.min(60, out.aiTrialDays));
  out.otpTtlSeconds = Math.max(60, Math.min(600, out.otpTtlSeconds));
  return out;
}

export async function getSettings(): Promise<AppSettings> {
  // اگر دیتابیس در دسترس نباشد (مثلاً مرحلهٔ build یا قطعی موقت)، پیش‌فرض‌ها برمی‌گردند
  // تا لندینگ/صفحات عمومی سفید نشوند.
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTINGS_KEY } });
    return coerce(row ? row.value : {});
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const merged = coerce({ ...current, ...patch });
  await prisma.setting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value: merged as unknown as object },
    update: { value: merged as unknown as object }
  });
  return merged;
}

export function smsPasswordConfigured(settings: AppSettings): boolean {
  return Boolean(settings.smsPasswordEnc);
}

/** آیا سرویس پیامک واقعاً آماده است؟ UI از همین برای نمایش هشدار استفاده می‌کند. */
export function smsReady(settings: AppSettings): boolean {
  return settings.smsEnabled && Boolean(settings.smsUsername) && Boolean(settings.smsPasswordEnc) && Boolean(settings.smsFrom);
}

export function smsPasswordPlain(settings: AppSettings): string {
  return settings.smsPasswordEnc ? decryptSecret(settings.smsPasswordEnc) : "";
}

export function aiKeyConfigured(settings: AppSettings): boolean {
  return Boolean(settings.aiKeyEnc);
}

export function aiKeyPlain(settings: AppSettings): string {
  return settings.aiKeyEnc ? decryptSecret(settings.aiKeyEnc) : "";
}

/** تنظیمات عمومی که لندینگ/پنل می‌بینند — بدون هیچ راز */
export function publicSettings(settings: AppSettings) {
  return {
    siteName: settings.siteName,
    siteTagline: settings.siteTagline,
    supportPhone: settings.supportPhone,
    aiEnabled: settings.aiEnabled,
    aiTrialDays: settings.aiTrialDays,
    donation: {
      enabled: settings.donationEnabled,
      title: settings.donationTitle,
      text: settings.donationText,
      url: settings.donationUrl,
      cardNumber: settings.donationCardNumber,
      cardHolder: settings.donationCardHolder,
      quickAmounts: settings.donationQuickAmounts
        .split(",")
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value) && value > 0)
    }
  };
}

export type PublicSettings = ReturnType<typeof publicSettings>;
