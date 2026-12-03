import "server-only";

import { prisma } from "@/lib/db";
import { aiKeyConfigured, aiKeyPlain, getSettings } from "@/lib/settings";

export type AiStatus = {
  allowed: boolean;
  reason: "ok" | "disabled" | "blocked" | "expired" | "no-key" | "trial";
  trialEndsAt: string | null;
  daysLeft: number;
  trialDays: number;
  donationEnabled: boolean;
};

export async function aiStatusFor(userId: string): Promise<AiStatus> {
  const settings = await getSettings();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const trialDays = settings.aiTrialDays;
  const base = {
    trialEndsAt: null as string | null,
    daysLeft: 0,
    trialDays,
    donationEnabled: settings.donationEnabled
  };
  if (!user) return { allowed: false, reason: "blocked", ...base };
  if (!settings.aiEnabled || !aiKeyConfigured(settings)) return { allowed: false, reason: "no-key", ...base };
  if (user.role === "ADMIN") {
    return { allowed: true, reason: "ok", ...base, trialEndsAt: user.aiAccessUntil?.toISOString() ?? null };
  }
  if (user.aiBlocked) return { allowed: false, reason: "blocked", ...base };
  const until = user.aiAccessUntil;
  if (!until) return { allowed: false, reason: "expired", ...base };
  const msLeft = until.getTime() - Date.now();
  const daysLeft = Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  if (msLeft <= 0) return { allowed: false, reason: "expired", ...base, trialEndsAt: until.toISOString(), daysLeft: 0 };
  return {
    allowed: true,
    reason: "trial",
    ...base,
    trialEndsAt: until.toISOString(),
    daysLeft
  };
}

/** بازنویسی هوشمند سمت سرور: کلید هرگز به مرورگر نمی‌رود. */
export async function rewriteWithAi(input: {
  userId: string;
  tasks: { id: string; title: string; status: string; category: string }[];
  instructions: string[];
}): Promise<{ ok: true; items: { id: string; before: string; after: string }[] } | { ok: false; message: string }> {
  const status = await aiStatusFor(input.userId);
  if (!status.allowed) {
    return { ok: false, message: "دسترسی به بازنویسی هوشمند فعال نیست." };
  }
  const settings = await getSettings();
  const key = aiKeyPlain(settings);
  const base = String(settings.aiUrl || "").replace(/\/+$/, "");
  const url = /\/chat\/completions$/i.test(base) ? base : `${base}/chat/completions`;

  const system = [
    "تو یک ویراستار فارسی گزارش‌های کاری هستی.",
    "فقط عنوان هر ردیف را کوتاه و رسمی بازنویسی کن و نتیجه را با شاهد و عدد روشن بیان کن.",
    "هیچ عددی را حذف یا تغییر نده. خروجی را فقط JSON بده با کلید items و آرایه‌ای از {id, title}.",
    ...input.instructions.map((instruction) => `دستور نگارشی: ${instruction}`)
  ].join("\n");

  const payload = {
    model: settings.aiModel,
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify({ tasks: input.tasks }) }
    ],
    response_format: { type: "json_object" }
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) {
      return { ok: false, message: `سرویس هوش مصنوعی پاسخ نداد (HTTP ${response.status}).` };
    }
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content || "";
    const parsed = JSON.parse(content) as { items?: { id?: string; title?: string }[] };
    const byId = new Map(input.tasks.map((task) => [task.id, task.title]));
    const items = (parsed.items || [])
      .filter((item) => item && typeof item.id === "string" && byId.has(item.id))
      .map((item) => ({ id: String(item.id), before: byId.get(String(item.id)) || "", after: String(item.title || "").trim() }))
      .filter((item) => item.after);
    if (!items.length) return { ok: false, message: "پاسخ هوش مصنوعی قابل استفاده نبود؛ گزارش فعلی دست‌نخورده ماند." };
    return { ok: true, items };
  } catch {
    return { ok: false, message: "اتصال به سرویس هوش مصنوعی برقرار نشد؛ گزارش آفلاین کامل کار می‌کند." };
  } finally {
    clearTimeout(timer);
  }
}
