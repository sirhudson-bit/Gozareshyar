/* آداپتور ملی‌پیامک — توابع خالص، بدون وابستگی به Next/Prisma تا در تست و CLI هم اجرا شوند. */

export type SmsTransport = "console" | "rest" | "asmx";

export type SmsRequest = {
  transport: SmsTransport;
  baseUrl: string;
  username: string;
  password: string;
  from: string;
  to: string;
  text: string;
  bodyId?: string;
  apiKey?: string;
};

export type SmsResult = { ok: boolean; providerId: string; error: string; raw?: string };

/** ارقام فارسی/عربی و پیشوندهای +98، 0098، 98 و 9… را به 09xxxxxxxxx تبدیل می‌کند. */
export function normalizePhone(input: unknown): string {
  if (input == null) return "";
  let s = String(input)
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d+]/g, "");
  if (s.startsWith("+98")) s = "0" + s.slice(3);
  else if (s.startsWith("0098")) s = "0" + s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
  else if (s.startsWith("9") && s.length === 10) s = "0" + s;
  return /^09\d{9}$/.test(s) ? s : "";
}

export function isValidPhone(input: unknown): boolean {
  return normalizePhone(input).length === 11;
}

const KNOWN_OPERATIONS = ["SendOtp", "SendSMS", "BaseServiceNumber", "SendByBaseNumber", "SendByBaseNumber2"];

const DEFAULT_REST_BASE = "https://api.payamak-panel.com/api/SendSMS";
const DEFAULT_ASMX_BASE = "https://api.payamak-panel.com/post/Send.asmx";
const DEFAULT_CONSOLE_BASE = "https://console.melipayamak.com/api/send/simple";

/** نشانی پایه را با خانواده‌ی انتقال هم‌خوان می‌کند: یک نشانی ذخیره‌شده از خانواده‌ی دیگر
    (مثلاً REST در حالت ASMX) به مسیر مستند همان خانواده هدایت می‌شود. */
export function familyBaseUrl(baseUrl: string, transport: SmsTransport): string {
  const raw = String(baseUrl || "").trim();
  const isAsmx = /Send\.asmx/i.test(raw);
  const isRest = /\/api\/SendSMS\b/i.test(raw);
  const isConsole = /console\.melipayamak\.com/i.test(raw);

  if (transport === "asmx") {
    if (isAsmx) return raw.replace(/\/+$/, "");
    return DEFAULT_ASMX_BASE;
  }
  if (transport === "rest") {
    if (isRest || (!isAsmx && !isConsole && raw)) return raw.replace(/\/+$/, "");
    return DEFAULT_REST_BASE;
  }
  if (isConsole) return raw.replace(/\/+$/, "");
  return DEFAULT_CONSOLE_BASE;
}

/** عملیات را روی میزبان رسمی به مسیر مستند می‌برد و در میزبان سفارشی عملیات انتهایی را جایگزین می‌کند
    تا هرگز …/SendOtp/SendSMS ساخته نشود. مسیر خانواده (/api/SendSMS) عملیات نیست و الحاق می‌شود. */
export function resolveSmsUrl(baseUrl: string, operation: "SendOtp" | "SendSMS" | "BaseServiceNumber"): string {
  let base = String(baseUrl || "").trim() || DEFAULT_REST_BASE;
  base = base.replace(/\?.*$/, "").replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) base = DEFAULT_REST_BASE;

  let url: URL;
  try {
    url = new URL(base);
  } catch {
    url = new URL(DEFAULT_REST_BASE);
  }
  const segments = url.pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1] || "";
  const previous = segments[segments.length - 2] || "";
  const isFamilyPath = previous.toLowerCase() === "api" && last === "SendSMS";
  if (KNOWN_OPERATIONS.includes(last) && !isFamilyPath) {
    segments[segments.length - 1] = operation;
  } else {
    segments.push(operation);
  }
  url.pathname = "/" + segments.join("/");
  return url.toString();
}

const OTP_ERRORS: Record<number, string> = {
  0: "نام کاربری یا رمز وب‌سرویس اشتباه است",
  2: "اعتبار پنل پیامک کافی نیست",
  3: "سقف ارسال روزانه پر شده است",
  4: "سقف حجم ارسال پر شده است",
  5: "خط فرستنده معتبر نیست",
  6: "پنل در حال به‌روزرسانی است",
  7: "متن پیام شامل کلمه‌ی فیلترشده است",
  9: "ارسال روی خطوط عمومی از API مجاز نیست",
  10: "کاربر غیرفعال است",
  11: "پیام ارسال نشد",
  12: "مدارک کاربر کامل نیست",
  14: "متن پیام نمی‌تواند لینک داشته باشد",
  15: "برای چند گیرنده باید «لغو11» در متن باشد",
  16: "گیرنده پیدا نشد",
  17: "متن پیام خالی است",
  18: "شماره‌ی گیرنده معتبر نیست",
  35: "شماره در لیست سیاه مخابرات است",
  108: "دسترسی IP محدود شده است",
  109: "دسترسی IP محدود شده است",
  110: "کلید وب‌سرویس نامعتبر است",
  111: "محدودیت کلید وب‌سرویس"
};

const PATTERN_ERRORS: Record<number, string> = {
  1: "دسترسی API غیرفعال است",
  2: "فقط یک گیرنده مجاز است",
  3: "خط فرستنده تعریف نشده است",
  4: "شناسه‌ی الگو پیدا نشد یا تأیید نشده است",
  5: "متن با متغیرهای الگو هم‌خوان نیست",
  6: "خطای داخلی سرویس",
  7: "خط فرستنده نامعتبر است",
  10: "لینک در متغیرهای الگو مجاز نیست"
};

/** کدهای مستند مثبت چاپ می‌شوند ولی روی سیم منفی می‌آیند: با abs جست‌وجو کن و 0 را 0 نگه دار. */
export function smsErrorMessage(code: number, kind: "otp" | "pattern" | "sms" = "otp"): string {
  if (code === 0) return OTP_ERRORS[0];
  const table = kind === "pattern" ? PATTERN_ERRORS : OTP_ERRORS;
  return table[Math.abs(code)] || `خطای سرویس پیامک (کد ${Math.abs(code)})`;
}

export function looksLikeHtml(body: string): boolean {
  const head = String(body || "").trim().slice(0, 200).toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html");
}

/** پاسخ ASMX: XML با یک عدد؛ مثبت = شناسه‌ی پیام، صفر/منفی = کد خطا */
export function parseAsmxResponse(body: string): SmsResult {
  if (looksLikeHtml(body)) {
    return { ok: false, providerId: "", error: "آدرس وب‌سرویس به صفحه‌ی HTML پاسخ داد؛ مسیر Send.asmx/SendOtp را بررسی کن.", raw: body.slice(0, 300) };
  }
  const stripped = String(body || "").replace(/<[^>]*>/g, "").trim();
  const value = Number(stripped);
  if (!Number.isFinite(value)) {
    return { ok: false, providerId: "", error: "پاسخ سرویس پیامک قابل خواندن نبود.", raw: body.slice(0, 300) };
  }
  if (value > 0) return { ok: true, providerId: String(value), error: "", raw: stripped };
  return { ok: false, providerId: "", error: smsErrorMessage(value, "otp"), raw: stripped };
}

/** پاسخ REST قدیمی: {Value, RetStatus, StrRetStatus} */
export function parseRestResponse(body: string): SmsResult {
  if (looksLikeHtml(body)) {
    return { ok: false, providerId: "", error: "آدرس وب‌سرویس به صفحه‌ی HTML پاسخ داد؛ مسیر /api/SendSMS را بررسی کن.", raw: body.slice(0, 300) };
  }
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return { ok: false, providerId: "", error: "پاسخ سرویس پیامک JSON معتبر نبود.", raw: body.slice(0, 300) };
  }
  const value = Number(data.Value);
  const status = Number(data.RetStatus);
  if (Number.isFinite(value) && value > 0 && (!Number.isFinite(status) || status === 200)) {
    return { ok: true, providerId: String(value), error: "", raw: body.slice(0, 300) };
  }
  if (Number.isFinite(status) && status !== 200) {
    return { ok: false, providerId: "", error: smsErrorMessage(status, "sms"), raw: body.slice(0, 300) };
  }
  const code = Number.isFinite(value) ? value : 0;
  return { ok: false, providerId: "", error: smsErrorMessage(code, "sms"), raw: body.slice(0, 300) };
}

/** پاسخ کنسول REST: {recId} یا {status, message} */
export function parseConsoleResponse(body: string): SmsResult {
  if (looksLikeHtml(body)) {
    return { ok: false, providerId: "", error: "پاسخ سرویس پیامک HTML بود؛ کلید API و آدرس را بررسی کن.", raw: body.slice(0, 300) };
  }
  try {
    const data = JSON.parse(body) as Record<string, unknown>;
    const recId = data.recId ?? data.RecId ?? data.messageId;
    if (recId != null && String(recId).length) return { ok: true, providerId: String(recId), error: "", raw: body.slice(0, 300) };
    const message = String(data.message || data.status || "خطای نامشخص");
    return { ok: false, providerId: "", error: message.slice(0, 200), raw: body.slice(0, 300) };
  } catch {
    return { ok: false, providerId: "", error: "پاسخ سرویس پیامک JSON معتبر نبود.", raw: body.slice(0, 300) };
  }
}

export function buildSmsRequest(req: SmsRequest): { url: string; body: string; contentType: string } {
  const { transport } = req;
  if (transport === "asmx") {
    const base = familyBaseUrl(req.baseUrl, "asmx");
    const url = `${base.replace(/\/+$/, "")}/SendOtp`;
    const params = new URLSearchParams({ username: req.username, password: req.password, from: req.from, to: req.to, code: req.text });
    return { url, body: params.toString(), contentType: "application/x-www-form-urlencoded; charset=UTF-8" };
  }
  if (transport === "rest") {
    const base = familyBaseUrl(req.baseUrl, "rest");
    if (req.bodyId) {
      const url = resolveSmsUrl(base, "BaseServiceNumber");
      const params = new URLSearchParams({
        username: req.username,
        password: req.password,
        text: req.text,
        to: req.to,
        bodyId: req.bodyId
      });
      return { url, body: params.toString(), contentType: "application/x-www-form-urlencoded; charset=UTF-8" };
    }
    const url = resolveSmsUrl(base, "SendSMS");
    const params = new URLSearchParams({
      username: req.username,
      password: req.password,
      from: req.from,
      to: req.to,
      text: req.text,
      isflash: "false"
    });
    return { url, body: params.toString(), contentType: "application/x-www-form-urlencoded; charset=UTF-8" };
  }
  // console — کلید API در مسیر
  const base = familyBaseUrl(req.baseUrl, "console");
  const url = `${base}/${encodeURIComponent(req.apiKey || req.password)}`;
  return {
    url,
    body: JSON.stringify({ from: req.from, to: req.to, text: req.text }),
    contentType: "application/json; charset=UTF-8"
  };
}

/** پیام OTP هرگز نباید در لاگ ذخیره شود؛ فقط یک نشانه‌ی بی‌خطر. */
export function redactSmsText(text: string, kind: string): string {
  if (kind !== "otp") return text;
  return text.replace(/\d{4,8}/g, "••••••");
}
