"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { aiStatusFor, rewriteWithAi } from "@/lib/ai";
import { getSettings } from "@/lib/settings";

export type AiRewriteResult =
  | { ok: true; items: { id: string; before: string; after: string }[]; daysLeft: number }
  | { ok: false; message: string; code?: "expired" | "blocked" | "no-key" | "disabled" };

export async function rewriteTitles(input: {
  tasks: { id: string; title: string; status: string; category: string }[];
  instructions: string[];
}): Promise<AiRewriteResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده؛ دوباره وارد شو." };

  const status = await aiStatusFor(user.id);
  if (!status.allowed) {
    const messages: Record<string, string> = {
      expired: "دورهٔ آزمایشی سه‌روزهٔ هوش مصنوعی به پایان رسید.",
      blocked: "دسترسی هوش مصنوعی این حساب بسته شده است.",
      "no-key": "سرویس هوش مصنوعی هنوز در تنظیمات مدیر پیکربندی نشده است.",
      disabled: "هوش مصنوعی خاموش است."
    };
    return {
      ok: false,
      code: status.reason === "no-key" ? "no-key" : status.reason === "blocked" ? "blocked" : "expired",
      message: messages[status.reason] || "دسترسی فعال نیست."
    };
  }

  const result = await rewriteWithAi({ userId: user.id, tasks: input.tasks, instructions: input.instructions });
  if (!result.ok) return { ok: false, message: result.message };
  return { ok: true, items: result.items, daysLeft: status.daysLeft };
}

export type AiInfo = {
  allowed: boolean;
  reason: string;
  daysLeft: number;
  trialDays: number;
  trialEndsAt: string | null;
  siteName: string;
  donationTitle: string;
  donationText: string;
  donationUrl: string;
  donationCardNumber: string;
  donationCardHolder: string;
  donationEnabled: boolean;
  quickAmounts: number[];
};

export async function aiInfo(): Promise<AiInfo | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const status = await aiStatusFor(user.id);
  const settings = await getSettings();
  return {
    allowed: status.allowed,
    reason: status.reason,
    daysLeft: status.daysLeft,
    trialDays: status.trialDays,
    trialEndsAt: status.trialEndsAt,
    siteName: settings.siteName,
    donationTitle: settings.donationTitle,
    donationText: settings.donationText,
    donationUrl: settings.donationUrl,
    donationCardNumber: settings.donationCardNumber,
    donationCardHolder: settings.donationCardHolder,
    donationEnabled: settings.donationEnabled,
    quickAmounts: settings.donationQuickAmounts
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0)
  };
}

export async function recordDonationIntent(input: { amount?: number; note?: string }): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  const { prisma } = await import("@/lib/db");
  await prisma.donation.create({
    data: {
      userId: user?.id ?? null,
      amount: input.amount && Number.isFinite(input.amount) ? Math.round(input.amount) : null,
      note: String(input.note || "").slice(0, 200),
      method: "intent"
    }
  });
  revalidatePath("/admin/donations");
  return { ok: true };
}
