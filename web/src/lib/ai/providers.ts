/* فهرست مدل‌های GapGPT — برگرفته از صفحهٔ قیمت رسمی
   https://gapgpt.ir/platform-v2/pricing (شناسه‌ها همان مقدار فیلد model هستند)
   و راهنمای شروع سریع https://gapgpt.ir/platform-v2/docs/quickstart (Base URL = https://api.gapgpt.ir/v1).
   قیمت‌ها به دلار برای هر یک میلیون توکن: ورودی / خروجی. */

export type AiModelInfo = {
  id: string;
  label: string;
  vendor: "GapGPT" | "GPT" | "Claude" | "Gemini" | "DeepSeek" | "سایر";
  note: string;
  input?: number;
  output?: number;
  cheap?: boolean;
};

export const GAPGPT_MODELS: AiModelInfo[] = [
  {
    id: "gapgpt-deepseek-v4.1-flash",
    label: "DeepSeek V4.1 Flash (میزبانی ایران)",
    vendor: "DeepSeek",
    note: "بدون تحریم‌شکن، کم‌تأخیر، ارزان‌ترین گزینهٔ متنی — پیشنهاد پیش‌فرض",
    input: 0.15,
    output: 0.6,
    cheap: true
  },
  {
    id: "gapgpt-gemma-26b-a4b",
    label: "Gemma 26B A4B (میزبانی ایران)",
    vendor: "GapGPT",
    note: "سبک و ارزان برای دسته‌بندی متنی",
    input: 0.08,
    output: 0.32,
    cheap: true
  },
  { id: "deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash", vendor: "DeepSeek", note: "نسخهٔ بین‌المللی همان مدل", input: 0.15, output: 0.6, cheap: true },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", vendor: "DeepSeek", note: "استدلال سنگین‌تر", input: 1.74, output: 3.48 },

  { id: "gpt-6-luna", label: "GPT-6 Luna", vendor: "GPT", note: "سریع و اقتصادی از خانوادهٔ GPT", input: 0.1, output: 0.5, cheap: true },
  { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", vendor: "GPT", note: "تعادل کیفیت و هزینه", input: 1.0, output: 5.0 },
  { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", vendor: "GPT", note: "مدل اصلی برای کدنویسی و کارهای روزمره", input: 2.0, output: 10.0 },
  { id: "gpt-6-astra", label: "GPT-6 Astra", vendor: "GPT", note: "سنگین‌ترین استدلال، گران‌ترین", input: 10.0, output: 50.0 },

  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", vendor: "Claude", note: "سریع و ارزان برای بازنویسی کوتاه", input: 0.1, output: 0.5, cheap: true },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", vendor: "Claude", note: "بهترین ترکیب سرعت و کیفیت نوشتار فارسی", input: 2.0, output: 10.0 },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", vendor: "Claude", note: "استدلال و تحلیل پیشرفته", input: 4.0, output: 20.0 },
  { id: "claude-fable-5-2", label: "Claude Fable 5.2", vendor: "Claude", note: "نوشتار خلاق و بلند", input: 8.0, output: 40.0 },

  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite", vendor: "Gemini", note: "ارزان و پرسرعت", input: 0.3, output: 2.5, cheap: true },
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", vendor: "Gemini", note: "متعادل و مناسب حجم بالا", input: 0.75, output: 3.75 },
  { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro (پیش‌نمایش)", vendor: "Gemini", note: "متن طولانی و استدلال", input: 2.0, output: 12.0 },
  { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", vendor: "Gemini", note: "نسل چهارم Gemini", input: 1.5, output: 7.5 },

  { id: "grok-4.6", label: "Grok 4.6", vendor: "سایر", note: "XAI — لحن آزادتر", input: 2.0, output: 6.0 },
  { id: "typesafe/jev-1.14", label: "Jev 1.14", vendor: "سایر", note: "پاسخ ساختاریافته و طبقه‌بندی، ارزان", input: 0.042, output: 0, cheap: true }
];

export const AI_PROVIDERS: { id: string; label: string; baseUrl: string; note: string }[] = [
  {
    id: "gapgpt",
    label: "GapGPT (ایران)",
    baseUrl: "https://api.gapgpt.ir/v1",
    note: "پرداخت ریالی، یک کلید برای GPT/Claude/Gemini/DeepSeek"
  },
  { id: "gapapi", label: "GapAPI (CDN خارج)", baseUrl: "https://api.gapapi.com/v1", note: "همان کلید، مسیر خارج از ایران" },
  { id: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1", note: "نیازمند کلید و دسترسی بین‌المللی" },
  { id: "custom", label: "سازگار با OpenAI (دلخواه)", baseUrl: "", note: "هر سرویسی با مسیر /chat/completions" }
];

/** نشانی کامل chat/completions از یک base_url؛ مسیر تکراری ساخته نمی‌شود. */
export function aiChatEndpoint(baseUrl: string): string {
  const fallback = "https://api.gapgpt.ir/v1";
  let base = String(baseUrl || "").trim() || fallback;
  base = base.replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) base = fallback;
  if (/\/chat\/completions$/i.test(base)) return base;
  return `${base}/chat/completions`;
}

export function aiModelsEndpoint(baseUrl: string): string {
  const chat = aiChatEndpoint(baseUrl);
  return chat.replace(/\/chat\/completions$/, "/models");
}

export function aiHostLabel(baseUrl: string): string {
  try {
    return new URL(aiChatEndpoint(baseUrl)).host;
  } catch {
    return "سرویس هوش مصنوعی";
  }
}

/** برچسب قیمت برای نمایش در انتخابگر مدل. */
export function modelPriceLabel(model: AiModelInfo): string {
  if (model.input == null) return "";
  const out = model.output ?? 0;
  if (out === 0) return `$${model.input}/M ورودی`;
  return `$${model.input}/M → $${out}/M`;
}
