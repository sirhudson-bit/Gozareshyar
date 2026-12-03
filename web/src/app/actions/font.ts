"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings, publicSettings, saveSettings } from "@/lib/settings";
import type { AdminResult } from "@/app/actions/admin";

const MAX_FONT_BYTES = 2 * 1024 * 1024; // ۲ مگابایت

/** پسوندهای مجاز فونت وب؛ woff2 سبک‌ترین و پیشنهاد اول است. */
const FONT_TYPES: Record<string, string> = {
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf"
};

const FONT_BUCKET_KEY = "brand-font";

async function requireAdmin(): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده." };
  if (user.role !== "ADMIN") return { ok: false, message: "دسترسی مدیر لازم است." };
  return { ok: true };
}

export async function uploadBrandFont(formData: FormData): Promise<AdminResult<{ name: string; size: number }>> {
  const guard = await requireAdmin();
  if (!guard.ok) return { ok: false, message: guard.message };

  const file = formData.get("font");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "فایل فونت انتخاب نشده است." };
  if (file.size > MAX_FONT_BYTES) {
    return { ok: false, message: "حجم فونت باید کمتر از ۲ مگابایت باشد (نسخهٔ woff2 سبک‌تر است)." };
  }

  const extension = (file.name.split(".").pop() || "").toLowerCase();
  const mime = FONT_TYPES[extension];
  if (!mime) return { ok: false, message: "فرمت فونت باید woff2، woff، ttf یا otf باشد." };

  const bytes = Buffer.from(await file.arrayBuffer());
  // امضای فایل: wOF2 / wOFF / 0x00010000 یا OTTO
  const signature = bytes.subarray(0, 4).toString("latin1");
  const looksValid =
    signature === "wOF2" || signature === "wOFF" || signature === "OTTO" || bytes[0] === 0x00 || bytes[0] === 0x74;
  if (!looksValid) return { ok: false, message: "فایل انتخاب‌شده فونت معتبر نیست." };

  // فقط یک فونت سفارشی نگه می‌داریم؛ نسخهٔ قبلی جایگزین می‌شود
  await prisma.asset.deleteMany({ where: { key: FONT_BUCKET_KEY } });
  await prisma.asset.create({
    data: { key: FONT_BUCKET_KEY, mime, size: bytes.length, data: bytes }
  });

  const familyName = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 60) || "فونت سفارشی";
  await saveSettings({
    brandFontAssetKey: FONT_BUCKET_KEY,
    brandFontName: familyName
  });

  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
  return { ok: true, message: "فونت بارگذاری و اعمال شد.", data: { name: familyName, size: bytes.length } };
}

export async function removeBrandFont(): Promise<AdminResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { ok: false, message: guard.message };
  await prisma.asset.deleteMany({ where: { key: FONT_BUCKET_KEY } });
  await saveSettings({ brandFontAssetKey: "", brandFontName: "" });
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
  return { ok: true, message: "فونت سفارشی حذف شد؛ فونت پیش‌فرض بازگشت." };
}

/** برای لایهٔ ریشه: آیا فونت سفارشی فعال است؟ (بدون افشای بایت‌ها) */
export async function activeBrandFont(): Promise<{ name: string; href: string } | null> {
  const settings = await getSettings();
  if (!settings.brandFontAssetKey) return null;
  return {
    name: settings.brandFontName || "فونت سفارشی",
    href: `/api/font?v=${encodeURIComponent(settings.brandFontName || "1")}`
  };
}

/** تنظیمات عمومی برای لندینگ */
export async function publicBranding() {
  const settings = await getSettings();
  return publicSettings(settings);
}
