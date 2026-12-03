/* موتور ساخت گزارش — پورت وفادار از src/js/30/40-report.js نسخه‌ی استاتیک.
   توابع خالص‌اند: خروجی فقط به پارامترها بستگی دارد، نه به state سراسری. */

import {
  cleanTitle,
  faDigits,
  formatNum,
  formatNumLatin,
  jalaliLabel,
  normalizePersian,
  parseJalaliInput,
  parseNum,
  persianDigitsInText,
  todayJalali
} from "@/lib/fa";
import type {
  Project,
  Report,
  ReportCounts,
  ReportItem,
  ReportSection,
  Rule,
  Settings,
  Task,
  TaskStatus
} from "@/lib/types";

export type EngineCtx = {
  settings: Settings;
  tasks: Task[];
  projects: Project[];
  rules: Rule[];
};

export const STATUS: Record<TaskStatus, { label: string; short: string; emoji: string; order: number }> = {
  done: { label: "انجام‌شده", short: "انجام‌شده", emoji: "✅", order: 0 },
  doing: { label: "در حال انجام", short: "در حال انجام", emoji: "🔄", order: 1 },
  blocked: { label: "مسدود", short: "مسدود", emoji: "⛔", order: 2 },
  planned: { label: "برنامه‌ی آینده", short: "آینده", emoji: "📌", order: 3 }
};

export function ruleOn(rules: Rule[], key: string): boolean {
  const rule = rules.find((r) => r.key === key);
  return rule ? rule.enabled !== false : true;
}

export function activeRuleConfig<T = unknown>(rules: Rule[], key: string, configKey: string, fallback: T): T {
  const rule = rules.find((r) => r.key === key);
  if (!rule || !rule.config) return fallback;
  const value = rule.config[configKey];
  return (value == null ? fallback : value) as T;
}

function reportNumber(rules: Rule[], value: unknown): string {
  return ruleOn(rules, "persianDigits") ? formatNum(value) : formatNumLatin(value);
}

function reportHours(rules: Rule[], value: unknown): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  const num = reportNumber(rules, n);
  return ruleOn(rules, "hoursUnit") ? num + " " + activeRuleConfig(rules, "hoursUnit", "unit", "ساعت") : num;
}

function reportPercent(rules: Rule[], value: unknown): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  const num = reportNumber(rules, n);
  return ruleOn(rules, "percentSymbol") ? num + activeRuleConfig(rules, "percentSymbol", "symbol", "٪") : num;
}

function applyCustomStructural(rules: Rule[], text: string): string {
  let out = String(text == null ? "" : text);
  rules
    .filter((r) => r.enabled && r.custom && r.type === "structural" && r.config && r.config.find)
    .forEach((r) => {
      const find = String(r.config.find || "");
      if (!find) return;
      out = out.split(find).join(String(r.config.replace || ""));
    });
  return out;
}

function removeFirstPerson(rules: Rule[], text: string): string {
  if (!ruleOn(rules, "noFirstPerson")) return text;
  let out = String(text);
  const words = activeRuleConfig<string[]>(rules, "noFirstPerson", "words", ["من", "ما", "خودم", "خودمان", "اینجانب"]);
  (Array.isArray(words) ? words : []).forEach((word) => {
    const w = normalizePersian(word);
    if (!w) return;
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[\\s،؛:()«»\\-])${escaped}(?=[\\s،؛:!؟.()«»\\-]|$)`, "gu");
    out = out.replace(re, "$1");
  });
  return out.replace(/\s{2,}/g, " ").trim();
}

export function transformReportText(rules: Rule[], text: string): string {
  let out = normalizePersian(text, { keepPunctuation: true });
  out = removeFirstPerson(rules, out);
  out = applyCustomStructural(rules, out);
  if (ruleOn(rules, "persianDigits")) out = persianDigitsInText(out);
  return out.trim();
}

function futureToneTitle(rules: Rule[], title: string): string {
  if (!ruleOn(rules, "futureTone")) return title;
  const suffix = activeRuleConfig(rules, "futureTone", "suffix", "انجام خواهد شد.") || "انجام خواهد شد.";
  const markers = /(خواهد شد|خواهد یافت|انجام می‌شود|انجام شود|برنامه‌ریزی شده|در برنامه)/;
  const out = title.replace(/[.،؛]+$/g, "").trim();
  if (!out) return out;
  if (markers.test(out)) return out;
  return out + " " + suffix;
}

/* --------------------------- هشدارهای نوشتاری --------------------------- */

function containsAnyWord(text: string, words: unknown): boolean {
  const list = Array.isArray(words) ? words : [];
  const normalized = normalizePersian(text);
  return list.some((word) => {
    const w = normalizePersian(word);
    if (!w) return false;
    const re = new RegExp(`(^|[\\s،؛:()«»\\-])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=[\\s،؛:!؟.()«»\\-]|$)`, "u");
    return re.test(normalized);
  });
}

function startsWithVerb(rules: Rule[], title: string): boolean {
  if (!ruleOn(rules, "verbStart")) return true;
  const verbs = activeRuleConfig<string[]>(rules, "verbStart", "verbs", []);
  if (!Array.isArray(verbs) || !verbs.length) return true;
  const word = normalizePersian(title.split(/\s+/)[0] || "");
  const normalizedTitle = normalizePersian(title);
  return verbs.some((verb) => {
    const v = normalizePersian(verb);
    return (
      word === v ||
      normalizedTitle === v ||
      normalizedTitle.startsWith(v + " ") ||
      normalizedTitle.startsWith(v + "\u200c")
    );
  });
}

function duplicateMap(tasks: Task[]): Map<string, number> {
  const map = new Map<string, number>();
  tasks.forEach((task) => {
    const key = normalizePersian(cleanTitle(task.title));
    if (!key) return;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return map;
}

export function taskWarnings(rules: Rule[], task: Task, dupes?: Map<string, number>): string[] {
  const warnings: string[] = [];
  const title = cleanTitle(task.title);
  const map = dupes || duplicateMap([task]);

  if (!title) {
    warnings.push("عنوان تسک خالی است.");
  } else {
    if (title.replace(/\s/g, "").length < 3) {
      warnings.push("این عنوان خیلی کوتاه است؛ نتیجه یا جزئیات بیشتری بنویس.");
    }
    if (ruleOn(rules, "vagueWarnings")) {
      const phrases = activeRuleConfig<string[]>(rules, "vagueWarnings", "phrases", []);
      const normalized = normalizePersian(title);
      const vague =
        Array.isArray(phrases) &&
        phrases.some((phrase) => {
          const p = normalizePersian(phrase);
          if (!p) return false;
          return (
            normalized === p ||
            normalized === p + " شد" ||
            (normalized.startsWith(p) && normalized.replace(p, "").trim().length < 4)
          );
        });
      if (vague) warnings.push("این عنوان خیلی کلی است؛ بهتر است نتیجه یا جزئیات بیشتری بنویسی.");
    }
    if (!startsWithVerb(rules, title)) {
      warnings.push("بهتر است ردیف با یک فعل کاری شروع شود؛ مثل رفع، توسعه یا بررسی.");
    }
    if (ruleOn(rules, "noFirstPerson")) {
      const words = activeRuleConfig(rules, "noFirstPerson", "words", ["من", "ما"]);
      if (containsAnyWord(title, words)) {
        warnings.push("ضمیر اول‌شخص در متن آمده؛ لحن گزارش رسمی‌تر می‌شود اگر حذف شود.");
      }
    }
    if ((map.get(normalizePersian(title)) || 0) > 1) {
      warnings.push("عنوان این تسک با تسک دیگری تکراری است.");
    }
  }

  if (task.status === "blocked" && !String(task.blocker || "").trim()) {
    warnings.push("تسک مسدود است، اما مانعش نوشته نشده.");
  }
  if (ruleOn(rules, "challengeSolutions") && task.status === "blocked" && !String(task.nextStep || "").trim()) {
    warnings.push("برای این مانع، یک راهکار یا اقدام بعدی پیشنهاد کن.");
  }
  const pending = (task.checklist || []).filter((item) => !item.done).length;
  if (task.status === "done" && pending > 0) {
    warnings.push(`وضعیت انجام‌شده است، ولی ${faDigits(pending)} مورد از چک‌لیست هنوز انجام نشده.`);
  }
  if (task.status === "planned" && !String(task.nextStep || "").trim() && !(task.futurePlans || []).length) {
    warnings.push("برای برنامه‌ی آینده، یک گام یا برنامه‌ی روشن بنویس.");
  }
  if (task.status === "done" && task.progress != null && Number(task.progress) < 100) {
    warnings.push("وضعیت «انجام‌شده» است، ولی درصد پیشرفت کمتر از ۱۰۰٪ است.");
  }
  if (task.hours != null && Number(task.hours) > 24) {
    warnings.push("ساعت صرف‌شده بیشتر از ۲۴ ساعت است؛ عدد را بررسی کن.");
  }
  return Array.from(new Set(warnings));
}

export function warningCount(ctx: EngineCtx): number {
  const dupes = duplicateMap(ctx.tasks);
  return ctx.tasks.filter((task) => taskWarnings(ctx.rules, task, dupes).length > 0).length;
}

/* ------------------------------ جزئیات ردیف ----------------------------- */

function reportProject(ctx: EngineCtx, task: Task): string {
  const project = normalizePersian(task.project || "");
  if (!project) return "";
  const fallback = normalizePersian(ctx.settings.defaultProject || "");
  if (fallback && project === fallback) return "";
  return project;
}

function reportDetails(ctx: EngineCtx, task: Task): string[] {
  if (!ruleOn(ctx.rules, "rowStructure")) return [];
  const parts: string[] = [];
  if (task.status === "done") parts.push("تکمیل‌شده");
  if (task.progress != null && task.status !== "planned") {
    parts.push(task.status === "doing" ? "پیشرفت " + reportPercent(ctx.rules, task.progress) : reportPercent(ctx.rules, task.progress));
  }
  if (task.hours != null && Number(task.hours) > 0) {
    parts.push((task.status === "planned" ? "برآورد " : "") + reportHours(ctx.rules, task.hours));
  }
  if (task.checklist?.length) {
    const checked = task.checklist.filter((item) => item.done).length;
    parts.push(`چک‌لیست: ${faDigits(checked)} از ${faDigits(task.checklist.length)}`);
  }
  const project = reportProject(ctx, task);
  if (project) parts.push("پروژه: " + transformReportText(ctx.rules, project));
  return parts;
}

function makeReportLine(ctx: EngineCtx, task: Task, sectionKey: string): ReportItem {
  let title = transformReportText(ctx.rules, cleanTitle(task.title));
  if (sectionKey === "tomorrow") title = futureToneTitle(ctx.rules, title);
  const details = reportDetails(ctx, task);
  let blocker = "";
  if (task.blocker) {
    blocker = transformReportText(ctx.rules, task.blocker);
    if (task.nextStep && sectionKey === "blocked") {
      blocker += "؛ اقدام بعدی: " + transformReportText(ctx.rules, task.nextStep);
    }
  } else if (sectionKey === "blocked") {
    blocker = "نیازمند بررسی و اقدام";
  }
  return { taskId: task.id, title: title || "بدون عنوان", details, blocker, status: task.status };
}

/* ------------------------------ قالب اداری ------------------------------ */

function fillReportPlaceholders(settings: Settings, text: string, dateLabel: string): string {
  const author = settings.author.trim() || settings.team.trim() || "این واحد";
  let out = String(text == null ? "" : text);
  out = out.replace(/\{تاریخ\}/g, dateLabel);
  out = out.replace(/\{نویسنده\}/g, author);
  out = out.replace(/\{سمت\}/g, settings.role.trim() || "کارشناس");
  out = out.replace(/\{تیم\}/g, settings.team.trim() || "تیم");
  out = out.replace(/\{پروژه\}/g, settings.defaultProject.trim() || "پروژه");
  return normalizePersian(out, { keepPunctuation: true }).replace(/\s{2,}/g, " ").trim();
}

function adminActivityDetails(ctx: EngineCtx, task: Task, grouped: boolean): string[] {
  const parts: string[] = [];
  if (!grouped) parts.push(STATUS[task.status]?.label || "");
  if (task.progress != null && task.status !== "planned") {
    parts.push(task.status === "doing" ? "پیشرفت " + reportPercent(ctx.rules, task.progress) : reportPercent(ctx.rules, task.progress));
  }
  if (task.hours != null && Number(task.hours) > 0) {
    parts.push((task.status === "planned" ? "برآورد " : "") + reportHours(ctx.rules, task.hours));
  }
  if (task.checklist?.length) {
    const checked = task.checklist.filter((item) => item.done).length;
    parts.push(`چک‌لیست: ${faDigits(checked)} از ${faDigits(task.checklist.length)}`);
  }
  const project = reportProject(ctx, task);
  if (project) parts.push("پروژه: " + transformReportText(ctx.rules, project));
  return parts.filter(Boolean);
}

function adminActivityItem(ctx: EngineCtx, task: Task, grouped: boolean): ReportItem {
  const raw = cleanTitle(task.title);
  const title = task.status === "planned" ? futureToneTitle(ctx.rules, transformReportText(ctx.rules, raw)) : transformReportText(ctx.rules, raw);
  return {
    taskId: task.id,
    title: title || "بدون عنوان",
    details: adminActivityDetails(ctx, task, grouped),
    blocker: "",
    status: task.status
  };
}

function buildAdminSections(ctx: EngineCtx, counts: ReportCounts, dateLabel: string): ReportSection[] {
  const sections: ReportSection[] = [];
  const grouped = ruleOn(ctx.rules, "activityGroups");
  const tasks = ctx.tasks;

  const activitySection: ReportSection = { key: "activities", title: "شرح فعالیت‌ها", emoji: "🗂️", numbered: true };
  if (grouped) {
    const order: TaskStatus[] = ["done", "doing", "blocked", "planned"];
    activitySection.groups = order
      .map((status) => ({
        key: status,
        title: STATUS[status].label,
        items: tasks.filter((task) => task.status === status).map((task) => adminActivityItem(ctx, task, true))
      }))
      .filter((group) => group.items.length);
  } else {
    activitySection.items = tasks.map((task) => adminActivityItem(ctx, task, false));
  }
  if (tasks.length || !ruleOn(ctx.rules, "emptyFields")) sections.push(activitySection);

  if (ruleOn(ctx.rules, "resultsNumbers")) {
    const items: ReportItem[] = [];
    const push = (title: string) => items.push({ taskId: "", title, details: [], blocker: "", status: "extra" });
    push(`تعداد فعالیت‌های انجام‌شده: ${faDigits(counts.done)} مورد`);
    if (counts.tasks > 0) {
      push(`نرخ تکمیل فعالیت‌ها: ${reportPercent(ctx.rules, Math.round((counts.done / counts.tasks) * 100))}`);
    }
    if (counts.totalHours > 0) push(`جمع ساعت کار ثبت‌شده: ${reportHours(ctx.rules, counts.totalHours)}`);
    const doing = tasks.filter((task) => task.status === "doing" && task.progress != null);
    if (doing.length) {
      const avg = Math.round(doing.reduce((sum, task) => sum + Number(task.progress), 0) / doing.length);
      push(`میانگین پیشرفت فعالیت‌های در حال انجام: ${reportPercent(ctx.rules, avg)}`);
    }
    if (counts.blocked > 0) push(`تعداد موانع نیازمند اقدام: ${faDigits(counts.blocked)} مورد`);
    if (counts.planned > 0) push(`تعداد فعالیت‌های در برنامه‌ی آینده: ${faDigits(counts.planned)} مورد`);
    sections.push({ key: "results", title: "نتایج و دستاوردها", emoji: "📈", items, bullet: true });
  }

  const challenges = tasks.filter((task) => task.status === "blocked" || String(task.blocker || "").trim());
  if (challenges.length || !ruleOn(ctx.rules, "emptyFields")) {
    const items: ReportItem[] = challenges.map((task) => ({
      taskId: task.id,
      title: transformReportText(ctx.rules, cleanTitle(task.title)),
      details: [],
      blocker: transformReportText(ctx.rules, task.blocker) || "نیازمند بررسی و اقدام",
      solution:
        ruleOn(ctx.rules, "challengeSolutions") && String(task.nextStep || "").trim()
          ? transformReportText(ctx.rules, cleanTitle(task.nextStep))
          : "",
      status: task.status
    }));
    sections.push({ key: "challenges", title: "چالش‌ها و مشکلات", emoji: "⚠️", items, bullet: true });
  }

  const planItems: ReportItem[] = [];
  tasks.forEach((task) => {
    (task.futurePlans || []).forEach((plan) => {
      if (!cleanTitle(plan.text)) return;
      planItems.push({
        taskId: task.id,
        title: futureToneTitle(ctx.rules, transformReportText(ctx.rules, cleanTitle(plan.text))),
        details: plan.date ? ["تاریخ: " + jalaliLabel(parseJalaliInput(plan.date), false, true)] : [],
        blocker: "",
        status: "extra"
      });
    });
  });
  if (planItems.length || !ruleOn(ctx.rules, "emptyFields")) {
    sections.push({ key: "future", title: "برنامه‌های آینده", emoji: "📌", items: planItems, bullet: true });
  }

  if (ruleOn(ctx.rules, "adminConclusion")) {
    const paragraphs: string[] = [];
    const custom = activeRuleConfig<string>(ctx.rules, "adminConclusion", "text", "");
    if (String(custom || "").trim()) {
      paragraphs.push(fillReportPlaceholders(ctx.settings, custom, dateLabel));
    } else if (counts.tasks === 0) {
      paragraphs.push("در این بازه فعالیتی ثبت نشده است.");
    } else {
      const parts: string[] = [];
      if (counts.done) parts.push(`${faDigits(counts.done)} فعالیت به پایان رسید`);
      if (counts.doing) parts.push(`${faDigits(counts.doing)} فعالیت در حال انجام است`);
      if (counts.blocked) parts.push(`${faDigits(counts.blocked)} مانع نیازمند پیگیری است`);
      if (counts.planned) parts.push(`${faDigits(counts.planned)} فعالیت در برنامه‌ی آینده است`);
      if (!parts.length) parts.push(`${faDigits(counts.tasks)} فعالیت ثبت شده است`);
      let sentence = parts.join("، ") + ".";
      if (counts.totalHours > 0) sentence += " جمع ساعت کار ثبت‌شده " + reportHours(ctx.rules, counts.totalHours) + " است.";
      paragraphs.push(sentence);
    }
    const suggestion = activeRuleConfig<string>(ctx.rules, "adminConclusion", "suggestion", "");
    if (String(suggestion || "").trim()) paragraphs.push(fillReportPlaceholders(ctx.settings, suggestion, dateLabel));
    if (paragraphs.length || !ruleOn(ctx.rules, "emptyFields")) {
      sections.push({ key: "conclusion", title: "جمع‌بندی و پیشنهادها", emoji: "🧭", paragraphs });
    }
  }

  return sections;
}

/* ------------------------------ متن و مارک‌داون ------------------------- */

function adminItemText(item: ReportItem): string {
  const parts = [item.title].concat(item.details || []);
  if (item.blocker) parts.push("مانع: " + item.blocker);
  if (item.solution) parts.push("راهکار: " + item.solution);
  return parts.join(" — ");
}

function briefCountText(count: number, hours: number): string {
  const parts = [faDigits(count) + " مورد"];
  if (hours > 0) parts.push(`${formatNum(hours)} ساعت`);
  return parts.join(" — ");
}

function briefHours(tasks: Task[], status: TaskStatus): number {
  return tasks.filter((task) => task.status === status).reduce((sum, task) => sum + (Number(task.hours) || 0), 0);
}

function toPlainText(report: Report, tasks: Task[]): string {
  if (report.template === "brief") {
    const c = report.counts;
    const tomorrow = report.sections.find((section) => section.key === "tomorrow");
    const tomorrowText = tomorrow?.items?.length ? tomorrow.items.map((item) => item.title).join("؛ ") : "برنامه‌ای ثبت نشده است.";
    let out = report.title + "\n";
    if (report.metaText) out += report.metaText + "\n";
    out += "\n";
    out += `انجام‌شده: ${briefCountText(c.done, briefHours(tasks, "done"))}\n`;
    out += `در حال انجام: ${briefCountText(c.doing, briefHours(tasks, "doing"))}\n`;
    out += `موانع: ${c.blocked ? faDigits(c.blocked) + " مورد نیازمند اقدام" : "موردی ثبت نشده است."}\n`;
    out += `برنامه‌ی فردا: ${tomorrowText}\n`;
    return out.trim();
  }
  if (report.template === "admin") {
    let out = report.title + "\n";
    if (report.metaText) out += report.metaText + "\n";
    if (report.intro) out += "\n" + report.intro + "\n";
    let n = 0;
    report.sections.forEach((section) => {
      out += `\n${section.emoji} ${section.title}\n`;
      if (section.paragraphs) {
        if (!section.paragraphs.length) out += "موردی ثبت نشده است.\n";
        else section.paragraphs.forEach((paragraph) => (out += paragraph + "\n"));
        return;
      }
      let wrote = false;
      const writeItems = (items: ReportItem[] | undefined, bullet: boolean) => {
        (items || []).forEach((item) => {
          wrote = true;
          if (bullet) out += "• " + adminItemText(item) + "\n";
          else {
            n += 1;
            out += faDigits(n) + ". " + adminItemText(item) + "\n";
          }
        });
      };
      if (section.groups) {
        section.groups.forEach((group) => {
          out += "— " + group.title + "\n";
          writeItems(group.items, false);
        });
      }
      if (section.items) writeItems(section.items, section.bullet === true);
      if (!wrote) out += "موردی ثبت نشده است.\n";
    });
    return out.replace(/\n{3,}/g, "\n\n").trim();
  }

  let out = report.title + "\n";
  if (report.metaText) out += report.metaText + "\n";
  let n = 0;
  report.sections.forEach((section) => {
    out += `\n${section.emoji} ${section.title}\n`;
    if (!section.items?.length) {
      out += "موردی ثبت نشده است.\n";
      return;
    }
    section.items.forEach((item) => {
      n += 1;
      const parts = [item.title].concat(item.details || []);
      if (item.blocker) parts.push("مانع: " + item.blocker);
      out += faDigits(n) + ". " + parts.join(" — ") + "\n";
    });
  });
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

function toMarkdown(report: Report, tasks: Task[]): string {
  if (report.template === "brief") {
    const c = report.counts;
    const tomorrow = report.sections.find((section) => section.key === "tomorrow");
    const tomorrowText = tomorrow?.items?.length ? tomorrow.items.map((item) => item.title).join("؛ ") : "برنامه‌ای ثبت نشده است.";
    let out = `## ${report.title}\n\n`;
    if (report.metaParts.length) {
      out += report.metaParts.map((p) => `**${p.label}:** ${p.value}`).join(" | ") + "\n\n";
    }
    out += `- **انجام‌شده:** ${briefCountText(c.done, briefHours(tasks, "done"))}\n`;
    out += `- **در حال انجام:** ${briefCountText(c.doing, briefHours(tasks, "doing"))}\n`;
    out += `- **موانع:** ${c.blocked ? faDigits(c.blocked) + " مورد نیازمند اقدام" : "موردی ثبت نشده است."}\n`;
    out += `- **برنامه‌ی فردا:** ${tomorrowText}\n`;
    return out.trim();
  }
  if (report.template === "admin") {
    let out = `## ${report.title}\n\n`;
    if (report.metaParts.length) out += report.metaParts.map((p) => `**${p.label}:** ${p.value}`).join(" | ") + "\n";
    if (report.intro) out += "\n" + report.intro + "\n";
    let n = 0;
    report.sections.forEach((section) => {
      out += `\n### ${section.emoji} ${section.title}\n\n`;
      if (section.paragraphs) {
        if (!section.paragraphs.length) out += "موردی ثبت نشده است.\n";
        else section.paragraphs.forEach((paragraph) => (out += paragraph + "\n\n"));
        return;
      }
      let wrote = false;
      const writeItems = (items: ReportItem[] | undefined, bullet: boolean) => {
        (items || []).forEach((item) => {
          wrote = true;
          if (bullet) out += "- " + adminItemText(item) + "\n";
          else {
            n += 1;
            out += faDigits(n) + ". " + adminItemText(item) + "\n";
          }
        });
      };
      if (section.groups) {
        section.groups.forEach((group, index) => {
          if (index > 0) out += "\n";
          out += `**${group.title}**\n\n`;
          writeItems(group.items, false);
        });
      }
      if (section.items) writeItems(section.items, section.bullet === true);
      if (!wrote) out += "موردی ثبت نشده است.\n";
    });
    return out.replace(/\n{3,}/g, "\n\n").trim();
  }

  let out = `## ${report.title}\n\n`;
  if (report.metaParts.length) {
    out += report.metaParts.map((p) => `**${p.label}:** ${p.value}`).join(" | ") + "\n";
  }
  let n = 0;
  report.sections.forEach((section) => {
    out += `\n### ${section.emoji} ${section.title}\n\n`;
    if (!section.items?.length) {
      out += "موردی ثبت نشده است.\n";
      return;
    }
    section.items.forEach((item) => {
      n += 1;
      const parts = [item.title].concat(item.details || []);
      if (item.blocker) parts.push("**مانع:** " + item.blocker);
      out += faDigits(n) + ". " + parts.join(" — ") + "\n";
    });
  });
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/* ------------------------------ ساختار گزارش --------------------------- */

export function buildReport(ctx: EngineCtx): Report {
  const tasks = ctx.tasks.filter((task) => cleanTitle(task.title));
  const jdate = todayJalali();
  const dateLabel = jalaliLabel(jdate, true, true);
  const template = ["daily", "brief", "admin"].includes(ctx.settings.template) ? ctx.settings.template : "daily";
  const titlePrefix = template === "brief" ? "خلاصه‌ی گزارش روزانه" : template === "admin" ? "گزارش کار اداری" : "گزارش روزانه";
  const title = `${titlePrefix} — ${dateLabel}`;

  const metaParts: Report["metaParts"] = [];
  const settings = ctx.settings;
  if (settings.author.trim()) metaParts.push({ label: "نویسنده", value: normalizePersian(settings.author), strong: true });
  if (settings.role.trim()) metaParts.push({ label: "سمت", value: normalizePersian(settings.role) });
  if (settings.team.trim()) metaParts.push({ label: "تیم", value: normalizePersian(settings.team) });
  if (settings.defaultProject.trim()) metaParts.push({ label: "پروژه", value: normalizePersian(settings.defaultProject), strong: true });
  const currentProject = ctx.projects.find((project) => project.name === settings.defaultProject.trim());
  if (currentProject && (currentProject.startDate || currentProject.endDate)) {
    const range = [currentProject.startDate, currentProject.endDate]
      .map((value) => (value ? jalaliLabel(parseJalaliInput(value), false, true) : ""))
      .filter(Boolean)
      .join(" تا ");
    if (range) metaParts.push({ label: "بازه‌ی پروژه", value: range });
  }
  const metaText = metaParts.map((p) => p.label + ": " + p.value).join(" | ");

  const done: Task[] = [];
  const doing: Task[] = [];
  const blocked: Task[] = [];
  const tomorrow: Task[] = [];
  const tomorrowExtras: { text: string; taskId: string }[] = [];
  const planExtras: { text: string; date: string; taskId: string }[] = [];
  const warnings: Report["warnings"] = [];
  const dupes = duplicateMap(tasks);
  let totalHours = 0;

  tasks.forEach((task) => {
    totalHours += Number(task.hours) || 0;
    const w = taskWarnings(ctx.rules, task, dupes);
    if (w.length) warnings.push({ taskId: task.id, messages: w });

    if (task.status === "done") done.push(task);
    else if (task.status === "planned") tomorrow.push(task);
    else if (task.status === "blocked") {
      if (ruleOn(ctx.rules, "blockersSection")) blocked.push(task);
      else doing.push(task);
    } else if (task.blocker && ruleOn(ctx.rules, "blockersSection")) {
      blocked.push(task);
    } else {
      doing.push(task);
    }

    if (task.status !== "planned" && task.status !== "blocked" && task.nextStep && cleanTitle(task.nextStep)) {
      tomorrowExtras.push({ text: transformReportText(ctx.rules, cleanTitle(task.nextStep)), taskId: task.id });
    }
    (task.futurePlans || []).forEach((plan) => {
      if (!cleanTitle(plan.text)) return;
      planExtras.push({
        text: transformReportText(ctx.rules, cleanTitle(plan.text)),
        date: plan.date || "",
        taskId: task.id
      });
    });
  });

  if (template === "admin") {
    const challengeTasks = tasks.filter((task) => task.status === "blocked" || String(task.blocker || "").trim());
    const counts: ReportCounts = {
      done: tasks.filter((task) => task.status === "done").length,
      doing: tasks.filter((task) => task.status === "doing").length,
      blocked: challengeTasks.length,
      planned: tasks.filter((task) => task.status === "planned").length,
      totalHours,
      tasks: tasks.length
    };
    const intro = ruleOn(ctx.rules, "adminIntro")
      ? fillReportPlaceholders(settings, activeRuleConfig<string>(ctx.rules, "adminIntro", "text", ""), dateLabel)
      : "";
    const report: Report = {
      template,
      title,
      dateLabel,
      jdate,
      metaParts,
      metaText,
      intro,
      sections: buildAdminSections(ctx, counts, dateLabel),
      counts,
      warnings,
      totalHours,
      empty: tasks.length === 0,
      text: "",
      markdown: ""
    };
    report.text = toPlainText(report, tasks);
    report.markdown = toMarkdown(report, tasks);
    return report;
  }

  const sections: ReportSection[] = [];
  const sectionDefs = [
    { key: "done", title: "انجام‌شده", emoji: "✅", tasks: done },
    { key: "doing", title: "در حال انجام", emoji: "🔄", tasks: doing },
    {
      key: "blocked",
      title: activeRuleConfig<string>(ctx.rules, "blockersSection", "title", "موانع و نیازمند اقدام") || "موانع و نیازمند اقدام",
      emoji: "⛔",
      tasks: blocked
    },
    { key: "tomorrow", title: "برنامه‌ی فردا", emoji: "📌", tasks: tomorrow }
  ];

  sectionDefs.forEach((def) => {
    if (def.key === "blocked" && !ruleOn(ctx.rules, "blockersSection")) return;
    const items: ReportItem[] = def.tasks.map((task) => makeReportLine(ctx, task, def.key));
    if (def.key === "tomorrow") {
      const seen = new Set(tomorrow.map((task) => cleanTitle(task.title)));
      tomorrowExtras.forEach((extra) => {
        const key = cleanTitle(extra.text);
        if (!key || seen.has(key)) return;
        seen.add(key);
        items.push({ taskId: extra.taskId, title: futureToneTitle(ctx.rules, extra.text), details: [], blocker: "", status: "planned", extra: true });
      });
      planExtras.forEach((extra) => {
        const key = cleanTitle(extra.text);
        if (!key || seen.has(key)) return;
        seen.add(key);
        items.push({
          taskId: extra.taskId,
          title: futureToneTitle(ctx.rules, extra.text),
          details: extra.date ? ["تاریخ: " + jalaliLabel(parseJalaliInput(extra.date), false, true)] : [],
          blocker: "",
          status: "planned",
          extra: true
        });
      });
    }
    if (items.length || !ruleOn(ctx.rules, "emptyFields")) {
      sections.push({ key: def.key, title: def.title, emoji: def.emoji, items });
    }
  });

  const counts: ReportCounts = {
    done: done.length,
    doing: doing.length,
    blocked: blocked.length,
    planned: tomorrow.length,
    totalHours,
    tasks: tasks.length
  };

  const report: Report = {
    template,
    title,
    dateLabel,
    jdate,
    metaParts,
    metaText,
    sections,
    counts,
    warnings,
    totalHours,
    empty: tasks.length === 0,
    text: "",
    markdown: ""
  };
  report.text = toPlainText(report, tasks);
  report.markdown = toMarkdown(report, tasks);
  return report;
}

/** خروجی CSV جدولی برای اکسل */
export function reportToCsv(report: Report): string {
  const header = ["بخش", "ردیف", "عنوان", "جزئیات", "مانع"];
  const rows: string[][] = [header];
  let n = 0;
  report.sections.forEach((section) => {
    const push = (item: ReportItem) => {
      n += 1;
      rows.push([section.title, String(n), item.title, (item.details || []).join(" | "), item.blocker || ""]);
    };
    if (section.groups) section.groups.forEach((group) => group.items.forEach(push));
    (section.items || []).forEach(push);
    (section.paragraphs || []).forEach((paragraph) => {
      n += 1;
      rows.push([section.title, String(n), paragraph, "", ""]);
    });
  });
  const cell = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
  return "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

/** شمارش ساده برای خلاصه‌ی مدیریتی */
export function briefSummary(ctx: EngineCtx) {
  const valid = ctx.tasks.filter((task) => cleanTitle(task.title));
  const hours = valid.reduce((sum, task) => sum + (Number(task.hours) || 0), 0);
  const blocked = valid.filter((task) => task.status === "blocked").length;
  return { total: valid.length, hours, blocked, parsed: parseNum(valid.length, 0) };
}
