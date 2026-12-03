/* ابزارهای متن فارسی و تاریخ شمسی — پورت مستقیم از موتور نسخه‌ی استاتیک */

export const ZWNJ = "\u200c";
export const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
];
export const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

export function faDigits(value: unknown): string {
  return String(value == null ? "" : value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

export function fa2(value: unknown): string {
  return faDigits(String(value)).padStart(2, "۰");
}

export function toLatinDigits(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

export function parseNum(value: unknown, fallback: number | null = null): number | null {
  if (value == null) return fallback;
  let s = toLatinDigits(value).replace(/[٬,\s]/g, "").replace(/٫/g, ".").replace(/[٪%]/g, "");
  s = s.replace(/[^0-9.\-]/g, "");
  if (!s || s === "." || s === "-") return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

export function formatNum(value: unknown, maxFrac = 2): string {
  let n = Number(value);
  if (!Number.isFinite(n)) return "";
  n = Math.round(n * Math.pow(10, maxFrac)) / Math.pow(10, maxFrac);
  const parts = String(n).split(".");
  const integer = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  const out = parts[1] ? integer + "٫" + parts[1] : integer;
  return faDigits(out);
}

export function formatNumLatin(value: unknown, maxFrac = 2): string {
  let n = Number(value);
  if (!Number.isFinite(n)) return "";
  n = Math.round(n * Math.pow(10, maxFrac)) / Math.pow(10, maxFrac);
  const parts = String(n).split(".");
  return parts[1] ? parts[0] + "." + parts[1] : parts[0];
}

const COMPOUND_WORDS: [string, string][] = [
  ["به روزرسانی", "به‌روزرسانی"],
  ["به روز", "به‌روز"],
  ["پیاده سازی", "پیاده‌سازی"],
  ["برنامه ریزی", "برنامه‌ریزی"],
  ["برنامه نویس", "برنامه‌نویس"],
  ["برنامه نویسی", "برنامه‌نویسی"],
  ["گزارش گیری", "گزارش‌گیری"],
  ["گزارش دهی", "گزارش‌دهی"],
  ["راه اندازی", "راه‌اندازی"],
  ["عیب یابی", "عیب‌یابی"],
  ["مستند سازی", "مستندسازی"],
  ["آماده سازی", "آماده‌سازی"],
  ["دسترسی پذیری", "دسترسی‌پذیری"],
  ["کاربر پسند", "کاربرپسند"],
  ["زمان بندی", "زمان‌بندی"],
  ["اولویت بندی", "اولویت‌بندی"],
  ["ساده سازی", "ساده‌سازی"],
  ["یکپارچه سازی", "یکپارچه‌سازی"],
  ["بهینه سازی", "بهینه‌سازی"]
];

export function normalizePersian(input: unknown, opts: { keepPunctuation?: boolean; singleLine?: boolean } = {}): string {
  if (input == null) return "";
  let s = String(input);
  s = s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ۀ/g, "ه").replace(/\u0640/g, "");
  s = s.replace(/[\u200b\u200e\u200f\u202a-\u202e\ufeff]/g, "");
  s = s.replace(/\u00a0/g, " ");
  s = s.replace(/\s*\u200c\s*/g, ZWNJ);
  s = s.replace(/(^|[\s(])(ن?می)\s+([آ-یئءؤ])/g, (_m, a, b, c) => a + b + ZWNJ + c);
  s = s.replace(
    /([آ-یئءؤ])\s+(ها|های|هایی|هایم|هایت|هایش|هایمان|هایتان|هایشان)(?=\s|$|[،؛:!؟.,])/g,
    "$1" + ZWNJ + "$2"
  );
  s = s.replace(/([آ-یئءؤ])\s+(تر|ترین)(?=\s|$|[،؛:!؟.,])/g, "$1" + ZWNJ + "$2");
  // پیش از ترکیب‌ها، فاصله‌ی داخل واژه‌های مرکب رایج را یکدست کن
  for (const [from, to] of COMPOUND_WORDS) {
    if (from !== to) s = s.split(from).join(to);
  }
  s = s.split("برنامه ی نویسی").join("برنامه‌نویسی");
  s = s.split("برنامه ی نويسي").join("برنامه‌نویسی");
  s = s.replace(/\s+([،؛:!؟.])/g, "$1");
  s = s.replace(/([،؛:!؟])(?=[^\s])/g, "$1 ");
  s = s.replace(/[ \t]+/g, " ");
  s = s.replace(/\n{3,}/g, "\n\n");
  if (opts.singleLine) s = s.replace(/\s+/g, " ");
  s = s.trim();
  if (opts.keepPunctuation !== true) s = s.replace(/[،؛.]+$/g, "").trim();
  return s;
}

export function cleanTitle(input: unknown): string {
  let s = normalizePersian(input, { keepPunctuation: false });
  s = s.replace(/^[\s\-–—•●▪◦*]+/, "").replace(/[\s\-–—•●▪◦*]+$/, "");
  return s.trim();
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function persianDigitsInText(value: unknown): string {
  return faDigits(value);
}

export function firstWord(value: unknown): string {
  const s = normalizePersian(value);
  return s.split(/\s+/)[0] || "";
}

/* ------------------------------ تاریخ شمسی ------------------------------ */

export type JDate = { jy: number; jm: number; jd: number };

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

function jalCal(jy: number) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm = 0;
  let jump = 0;
  let leap = 0;
  let leapG = 0;
  let march = 0;
  let n = 0;
  if (jy < jp || jy >= breaks[bl - 1]) throw new Error("سال شمسی نامعتبر است");
  for (let i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

export function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

export function d2j(jdn: number): JDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  let jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    jdn1f = g2d(gy - 1, 3, jalCal(jy).march);
    k = jdn - jdn1f;
    if (k < 0) return { jy, jm: 1, jd: 1 };
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export function gToJ(gy: number, gm: number, gd: number): JDate {
  return d2j(g2d(gy, gm, gd));
}

export function jToG(jy: number, jm: number, jd: number) {
  return d2g(j2d(jy, jm, jd));
}

export function isLeapJalali(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalali(jy) ? 30 : 29;
}

export function todayJalali(): JDate {
  const now = new Date();
  return gToJ(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function weekdayOfJalali(jy: number, jm: number, jd: number): number {
  const g = jToG(jy, jm, jd);
  const dow = new Date(g.gy, g.gm - 1, g.gd).getDay();
  return (dow + 1) % 7;
}

export function jalaliLabel(j: JDate | null, withWeekday = false, withYear = true): string {
  if (!j) return "";
  const parts: string[] = [];
  if (withWeekday) parts.push(WEEKDAYS[weekdayOfJalali(j.jy, j.jm, j.jd)]);
  parts.push(faDigits(j.jd), MONTHS[j.jm - 1]);
  if (withYear) parts.push(faDigits(j.jy));
  return parts.join(" ");
}

export function jalaliISO(j: JDate | null): string {
  if (!j) return "";
  return String(j.jy).padStart(4, "0") + "-" + String(j.jm).padStart(2, "0") + "-" + String(j.jd).padStart(2, "0");
}

export function parseJalaliInput(value: unknown): JDate | null {
  if (!value) return null;
  const s = toLatinDigits(value).trim();
  const m = s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (!m) return null;
  let jy = Number(m[1]);
  const jm = Number(m[2]);
  const jd = Number(m[3]);
  if (jy > 1700) return gToJ(jy, jm, jd);
  if (jy < 1200) jy += 1300;
  if (jm < 1 || jm > 12 || jd < 1 || jd > jalaliMonthLength(jy, jm)) return null;
  return { jy, jm, jd };
}

export function jalaliDisplayFromISO(value: string): string {
  const j = parseJalaliInput(value);
  return j ? jalaliLabel(j, false, true) : "";
}

export function nowTimeLabel(): string {
  const d = new Date();
  return faDigits(String(d.getHours()).padStart(2, "0")) + ":" + faDigits(String(d.getMinutes()).padStart(2, "0"));
}

export function isoDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const j = gToJ(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return jalaliLabel(j, false, true);
}

export function datetimeFa(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  const j = gToJ(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return `${jalaliLabel(j, true, true)} — ${faDigits(String(d.getHours()).padStart(2, "0"))}:${faDigits(
    String(d.getMinutes()).padStart(2, "0")
  )}`;
}
