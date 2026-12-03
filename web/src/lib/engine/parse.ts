/* پارسر «ورودی سریع» — پورت extractMeta/parseQuickText از src/js/10-tasks.js
   هر خط متن را به یک تسک با وضعیت، ساعت، درصد، پروژه، مسئول، مانع و گام بعدی تبدیل می‌کند. */

import { cleanTitle, normalizePersian, parseJalaliInput, jalaliISO, parseNum, clamp } from "@/lib/fa";

import { sanitizeFuturePlans, uid } from "@/lib/workspace";
import type { Task, TaskStatus } from "@/lib/types";

export function newTask(partial: Partial<Task> = {}): Task {
  return {
    id: uid(),
    title: "",
    raw: "",
    status: "doing",
    category: "",
    progress: null,
    hours: null,
    project: "",
    owner: "",
    blocker: "",
    nextStep: "",
    date: "",
    source: "manual",
    order: 0,
    checklist: [],
    futurePlans: sanitizeFuturePlans(partial.futurePlans),
    ...partial
  };
}

export function detectStatus(text: string): TaskStatus {
  const s = normalizePersian(text).toLowerCase();
  const done = /(انجام شد|انجام‌شد|انجام شده|تکمیل شد|تکمیل شده|تمام شد|کامل شد|رفع شد|بررسی شد|تحویل شد|بسته شد|منتشر شد|کار شد|کار انجام شد|done|completed)/;
  const blocked = /(مسدود|بلاک|دسترسی نداریم|دسترسی نداشتیم|نداریم|نداشتیم|نمی‌توانیم|نمی توانیم|منتظر|وابسته به|نیازمند دسترسی|مانع\s*[:：]|blocked|on hold)/;
  const planned = /(فردا|برنامه‌ی آینده|برنامه اینده|در آینده|قرار است|خواهد شد|خواهد یافت|باید انجام|در برنامه|planned|todo)/;
  const doing = /(در حال|درحال|ادامه|جریان|پیشرفت|doing|in progress)/;
  if (blocked.test(s)) return "blocked";
  if (done.test(s)) return "done";
  if (planned.test(s)) return "planned";
  if (doing.test(s)) return "doing";
  return "doing";
}

export function stripLeadingMarker(line: string): string {
  return String(line).replace(/^\s*(?:[-–—•●▪◦*+]|[0-9۰-۹٠-٩]{1,2}[.)])\s*/, "");
}

export type ExtractedMeta = {
  hours: number | null;
  progress: number | null;
  project: string;
  owner: string;
  category: string;
  blocker: string;
  nextStep: string;
  date: string;
  title: string;
  status: TaskStatus;
};

export function extractMeta(line: string, defaultProject = ""): ExtractedMeta {
  const result: ExtractedMeta = {
    hours: null,
    progress: null,
    project: "",
    owner: "",
    category: "",
    blocker: "",
    nextStep: "",
    date: "",
    title: "",
    status: "doing"
  };
  let rest = stripLeadingMarker(String(line));
  const take = (re: RegExp, apply: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (m) {
      apply(m);
      rest = rest.replace(m[0], " ");
    }
  };

  take(/(?:^|[\s(—–-])([0-9۰-۹]+(?:[.,٫][0-9۰-۹]+)?)\s*(?:ساعت|ساعتی|ساعته)(?=$|[\s,،;)|—–-])/u, (m) => {
    const n = parseNum(m[1]);
    if (n != null) result.hours = n;
  });
  take(/([0-9۰-۹]+(?:[.,٫][0-9۰-۹]+)?)\s*(?:٪|%)/u, (m) => {
    const n = parseNum(m[1]);
    if (n != null) result.progress = clamp(n, 0, 100);
  });
  if (result.progress == null) {
    take(/پیشرفت\s*[:：]?\s*([0-9۰-۹]+)/u, (m) => {
      const n = parseNum(m[1]);
      if (n != null) result.progress = clamp(n, 0, 100);
    });
  }
  if (result.progress != null) rest = rest.replace(/پیشرفت\s*[:：]?\s*/g, " ");
  take(/پروژه(?:‌ی)?\s*[:：]\s*([^|،,;\t]+)/u, (m) => {
    result.project = normalizePersian(m[1]);
  });
  take(/مسئول(?:‌ی)?\s*[:：]\s*([^|،,;\t]+)/u, (m) => {
    result.owner = normalizePersian(m[1]);
  });
  take(/دسته(?:‌بندی)?\s*[:：]\s*([^|،,;\t]+)/u, (m) => {
    result.category = normalizePersian(m[1]);
  });
  take(/(?:گام بعدی|اقدام بعدی|برنامه‌ی بعدی)\s*[:：]\s*([^|]+)/u, (m) => {
    result.nextStep = normalizePersian(m[1], { keepPunctuation: true });
  });
  take(/مانع(?:‌ها|ها)?\s*[:：]\s*([^|—–]+)/u, (m) => {
    result.blocker = normalizePersian(m[1], { keepPunctuation: true });
  });
  take(/تاریخ\s*[:：]\s*([0-9۰-۹]{4}[\/\-][0-9۰-۹]{1,2}[\/\-][0-9۰-۹]{1,2})/u, (m) => {
    const j = parseJalaliInput(m[1]);
    if (j) result.date = jalaliISO(j);
  });

  const status = detectStatus(line);
  result.status = status;
  let titleSource = rest;
  const statusPhrases = [
    "در حال کار", "کار شد", "انجام شد", "بررسی شد", "ادامه کار", "انجام کارها",
    "در حال انجام", "در حال بررسی", "تکمیل شد", "تکمیل شده", "انجام شده",
    "تمام شد", "کامل شد", "رفع شد", "تحویل شد", "بسته شد", "مسدود شد",
    "در آینده", "برنامه‌ی آینده", "قرار است", "خواهد شد", "خواهد یافت", "انجام شود",
    "باید انجام شود", "در برنامه"
  ];
  statusPhrases.forEach((phrase) => {
    const re = new RegExp("(^|[\\s—–-])" + phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=$|[\\s—–-])", "g");
    titleSource = titleSource.replace(re, " ");
  });
  titleSource = titleSource
    .replace(/^\s*(امروز|دیروز|فردا|همچنین|و)\s+/u, "")
    .replace(/\s*\((?:انجام شد|در حال انجام|مسدود|فردا)\)\s*/gu, " ")
    .replace(/\s*—\s*$/u, "")
    .replace(/\(\s*\)/g, " ")
    .replace(/([—–-])(?:\s*[—–-])+/g, "$1")
    .replace(/[—–-]{2,}/g, "—");

  result.title = cleanTitle(titleSource);
  if (status === "blocked") {
    result.title = cleanTitle(result.title.replace(/\s*(هم نداریم|نداریم|نداشتیم|مسدود است|مسدود|منتظریم|منتظر)$/u, ""));
  }
  if (status === "planned") {
    result.title = cleanTitle(
      result.title
        .replace(/^\s*(باید|قرار است)\s+/u, "")
        .replace(/\s*(فردا|در آینده|برنامه‌ی آینده|انجام شود|انجام خواهد شد)$/u, "")
    );
  }
  if (!result.title) result.title = cleanTitle(stripLeadingMarker(line));
  if (status === "blocked" && !result.blocker) {
    const b = normalizePersian(line, { keepPunctuation: true });
    if (/(نداریم|نداشتیم|مسدود|منتظر|نیازمند|وابسته)/.test(b)) result.blocker = b;
  }
  if (status === "planned" && !result.nextStep) result.nextStep = result.title;
  if (!result.project && defaultProject) result.project = defaultProject;
  return result;
}

function splitImportLine(line: string): string[] {
  if (line.includes("\t")) return line.split(/\t+/).map((s) => s.trim()).filter(Boolean);
  if (/\s\|\s/.test(line)) return line.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
  if (/\s{2,}/.test(line)) return line.split(/\s{2,}/).map((s) => s.trim()).filter(Boolean);
  return [line];
}

const HEADER_HINTS = ["عنوان", "وضعیت", "ساعت", "پروژه", "مسئول", "مانع", "دسته", "تاریخ", "پیشرفت", "گام"];

function isHeaderishRow(cells: string[]): boolean {
  let hits = 0;
  cells.forEach((cell) => {
    const value = normalizePersian(cell);
    if (HEADER_HINTS.some((hint) => value.includes(hint))) hits += 1;
  });
  return hits >= Math.max(2, Math.ceil(cells.length / 2));
}

export function parseQuickText(text: string, defaultProject = "", source = "paste"): Task[] {
  const lines = String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const created: Task[] = [];
  lines.forEach((line, index) => {
    const cells = splitImportLine(line);
    if (index === 0 && cells.length > 1 && isHeaderishRow(cells)) return;
    const mainLine = cells.length > 1 ? cells.join(" — ") : line;
    const meta = extractMeta(mainLine, defaultProject);
    if (!meta.title) return;
    created.push(
      newTask({
        title: meta.title,
        raw: line,
        status: meta.status,
        category: meta.category,
        progress: meta.progress,
        hours: meta.hours,
        project: meta.project,
        owner: meta.owner,
        blocker: meta.blocker,
        nextStep: meta.nextStep,
        date: meta.date,
        source
      })
    );
  });
  return created;
}
