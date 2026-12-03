import "server-only";

import { prisma } from "@/lib/db";
import { aiKeyConfigured, aiKeyPlain, getSettings } from "@/lib/settings";
import { aiChatEndpoint, aiModelsEndpoint, aiHostLabel } from "@/lib/ai/providers";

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
  return { allowed: true, reason: "trial", ...base, trialEndsAt: until.toISOString(), daysLeft };
}

export type AiCallResult =
  | { ok: true; content: string; model: string; usage?: { prompt: number; completion: number } }
  | { ok: false; message: string; status?: number };

/** خطاهای HTTP ارائه‌دهنده را به یک جملهٔ فارسی قابل اقدام تبدیل می‌کند. */
export function describeAiError(status: number, body: string): string {
  const snippet = String(body || "").replace(/\s+/g, " ").slice(0, 200);
  if (status === 401 || status === 403) return "کلید API پذیرفته نشد. کلید را در پنل مدیریت بازبینی کن.";
  if (status === 402) return "اعتبار حساب هوش مصنوعی کافی نیست؛ حساب ارائه‌دهنده را شارژ کن.";
  if (status === 404) return "نشانی سرویس یا شناسهٔ مدل پیدا نشد. base_url و نام مدل را بررسی کن.";
  if (status === 429) return "سقف درخواست یا نرخ ارسال پر شده است؛ کمی بعد دوباره تلاش کن.";
  if (status >= 500) return "سرویس هوش مصنوعی موقتاً در دسترس نیست.";
  return `سرویس هوش مصنوعی پاسخ نداد (HTTP ${status})${snippet ? " — " + snippet : ""}.`;
}

/** یک فراخوانی chat/completions سازگار با OpenAI (GapGPT، GapAPI، OpenAI، هر میزبان دلخواه). */
export async function chatCompletion(input: {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<AiCallResult> {
  const settings = await getSettings();
  if (!settings.aiEnabled) return { ok: false, message: "سرویس هوش مصنوعی در تنظیمات خاموش است." };
  const key = aiKeyPlain(settings);
  if (!key) return { ok: false, message: "کلید API هوش مصنوعی تنظیم نشده است." };

  const url = aiChatEndpoint(settings.aiUrl);
  const payload: Record<string, unknown> = {
    model: settings.aiModel,
    temperature: input.temperature ?? 0.2,
    messages: input.messages
  };
  if (input.maxTokens) payload.max_tokens = input.maxTokens;
  if (input.jsonMode) payload.response_format = { type: "json_object" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), input.timeoutMs ?? 45000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store"
    });
    const body = await response.text();
    if (!response.ok) return { ok: false, message: describeAiError(response.status, body), status: response.status };
    let data: {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    try {
      data = JSON.parse(body);
    } catch {
      return { ok: false, message: "پاسخ سرویس JSON معتبر نبود." };
    }
    const content = data.choices?.[0]?.message?.content || "";
    if (!content.trim()) return { ok: false, message: "پاسخ سرویس خالی بود." };
    return {
      ok: true,
      content,
      model: data.model || settings.aiModel,
      usage: data.usage
        ? { prompt: Number(data.usage.prompt_tokens || 0), completion: Number(data.usage.completion_tokens || 0) }
        : undefined
    };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      message: aborted
        ? "پاسخ سرویس در زمان مجاز نرسید؛ مدل کند است یا شبکه قطع است."
        : `اتصال به ${aiHostLabel(settings.aiUrl)} برقرار نشد.`
    };
  } finally {
    clearTimeout(timer);
  }
}

/** بازنویسی عنوان‌ها: خروجی JSON، اعتبارسنجی شناسه‌ها، و هرگز کلید در مرورگر. */
export async function rewriteWithAi(input: {
  tasks: { id: string; title: string; status: string; category: string }[];
  instructions: string[];
}): Promise<{ ok: true; items: { id: string; before: string; after: string }[]; model: string } | { ok: false; message: string }> {
  const system = [
    "تو ویراستار فارسی گزارش‌های کاری هستی.",
    "برای هر ردیف فقط عنوان را کوتاه، رسمی و قابل پیگیری بازنویسی کن؛ نتیجه یا شاهد را روشن بیان کن.",
    "هیچ عدد، درصد یا واحد ساعتی را حذف یا تغییر نده.",
    'خروجی را فقط و فقط یک شیء JSON بده به شکل {"items":[{"id":"...","title":"..."}]} بدون هیچ متن اضافه.',
    ...input.instructions.slice(0, 8).map((instruction) => `دستور نگارشی: ${instruction}`)
  ].join("\n");

  const result = await chatCompletion({
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify({ tasks: input.tasks }) }
    ],
    temperature: 0.15,
    jsonMode: true
  });
  if (!result.ok) return { ok: false, message: result.message };

  const byId = new Map(input.tasks.map((task) => [task.id, task.title]));
  let parsed: { items?: { id?: string; title?: string }[] };
  try {
    const cleaned = result.content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, message: "پاسخ مدل JSON معتبر نبود؛ گزارش فعلی دست‌نخورده ماند." };
  }

  const items = (parsed.items || [])
    .filter((item) => item && typeof item.id === "string" && byId.has(item.id))
    .map((item) => ({ id: String(item.id), before: byId.get(String(item.id)) || "", after: String(item.title || "").trim() }))
    .filter((item) => item.after);

  if (!items.length) return { ok: false, message: "پاسخ مدل قابل استفاده نبود؛ گزارش فعلی دست‌نخورده ماند." };
  return { ok: true, items, model: result.model };
}

export type AiProbeStep = { key: string; label: string; ok: boolean | null; detail: string };

/** تست اتصال سه‌مرحله‌ای: پیکربندی → کلید/فهرست مدل‌ها → یک پاسخ واقعی. برای پنل مدیریت. */
export async function probeAi(override?: { baseUrl?: string; model?: string; apiKey?: string }): Promise<{
  ok: boolean;
  steps: AiProbeStep[];
}> {
  const settings = await getSettings();
  const baseUrl = (override?.baseUrl || settings.aiUrl || "").trim();
  const model = (override?.model || settings.aiModel || "").trim();
  const key = (override?.apiKey || aiKeyPlain(settings) || "").trim();
  const steps: AiProbeStep[] = [];

  steps.push({
    key: "config",
    label: "پیکربندی",
    ok: Boolean(baseUrl && model && key),
    detail: baseUrl
      ? `${aiHostLabel(baseUrl)} · مدل: ${model || "تعیین نشده"}${key ? "" : " · کلید تنظیم نشده"}`
      : "نشانی سرویس تنظیم نشده"
  });
  if (!baseUrl || !key) return { ok: false, steps };

  // ۱) فهرست مدل‌ها — ثابت می‌کند کلید و میزبان درست‌اند
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(aiModelsEndpoint(baseUrl), {
      headers: { Authorization: `Bearer ${key}` },
      signal: controller.signal,
      cache: "no-store"
    });
    clearTimeout(timer);
    const body = await response.text();
    if (response.ok) {
      let ids: string[] = [];
      try {
        const data = JSON.parse(body) as { data?: { id?: string }[] };
        ids = (data.data || []).map((entry) => String(entry.id || "")).filter(Boolean);
      } catch {
        // فهرست مدل‌ها اجباری نیست
      }
      steps.push({
        key: "auth",
        label: "کلید و دسترسی",
        ok: true,
        detail: ids.length
          ? `${ids.length} مدل در دسترس؛ مدل انتخابی ${ids.includes(model) ? "در فهرست هست" : "در فهرست دیده نشد"}`
          : "کلید پذیرفته شد"
      });
    } else {
      steps.push({ key: "auth", label: "کلید و دسترسی", ok: false, detail: describeAiError(response.status, body) });
    }
  } catch {
    steps.push({ key: "auth", label: "کلید و دسترسی", ok: null, detail: "فهرست مدل‌ها در دسترس نبود؛ تست پاسخ واقعی ادامه می‌دهد" });
  }

  // ۲) یک پاسخ واقعی کوتاه — سخت‌گیرانه‌ترین سنجه
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let reply: { ok: boolean; detail: string };
  try {
    const response = await fetch(aiChatEndpoint(baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 24,
        messages: [
          { role: "system", content: "فقط با کلمهٔ «سلام» پاسخ بده." },
          { role: "user", content: "تست اتصال" }
        ]
      }),
      signal: controller.signal,
      cache: "no-store"
    });
    const body = await response.text();
    if (!response.ok) {
      reply = { ok: false, detail: describeAiError(response.status, body) };
    } else {
      const data = JSON.parse(body) as { choices?: { message?: { content?: string } }[]; model?: string };
      const content = data.choices?.[0]?.message?.content?.trim() || "";
      reply = {
        ok: true,
        detail: `پاسخ دریافت شد (مدل: ${data.model || model})${content ? " — «" + content.slice(0, 40) + "»" : ""}`
      };
    }
  } catch {
    reply = { ok: false, detail: "پاسخ واقعی در زمان مجاز نرسید" };
  } finally {
    clearTimeout(timer);
  }
  steps.push({ key: "reply", label: "پاسخ واقعی", ok: reply.ok, detail: reply.detail });

  return { ok: steps.every((step) => step.ok !== false), steps };
}
