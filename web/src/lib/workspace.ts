/* اعتبارسنجی و نرمال‌سازی داده‌ی workspace — همان قواعد نسخه‌ی استاتیک
   (src/js/00-core.js) تا داده‌ی مهاجرت‌شده دقیقاً همان رفتار را بدهد. */

import { DEFAULT_RULES, DEFAULT_SETTINGS } from "@/lib/engine/defaults";
import { cleanTitle, normalizePersian, parseNum } from "@/lib/fa";
import type {
  ChecklistItem,
  FuturePlan,
  HistoryItem,
  Project,
  ReportCounts,
  Rule,
  Settings,
  Task,
  TaskStatus,
  WorkspaceData
} from "@/lib/types";

export const WORKSPACE_VERSION = 1;

let uidCounter = 0;
export function uid(prefix = "t"): string {
  uidCounter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function emptyWorkspace(): WorkspaceData {
  return {
    settings: clone(DEFAULT_SETTINGS),
    tasks: [],
    projects: [],
    rules: clone(DEFAULT_RULES),
    history: []
  };
}

export function sanitizeChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") {
        return { id: uid("c"), text: normalizePersian(item, { keepPunctuation: true }), done: false };
      }
      const source = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      return {
        id: typeof source.id === "string" && source.id ? source.id : uid("c"),
        text: normalizePersian(source.text, { keepPunctuation: true }),
        done: Boolean(source.done)
      };
    })
    .filter((item) => item.text);
}
export function sanitizeFuturePlans(value: unknown): FuturePlan[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const source = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      return {
        id: typeof source.id === "string" && source.id ? source.id : uid("p"),
        text: typeof source.text === "string" ? source.text.trim() : "",
        date: typeof source.date === "string" ? source.date : ""
      };
    })
    .filter((item) => item.text);
}

const STATUSES: TaskStatus[] = ["done", "doing", "blocked", "planned"];

export function sanitizeTask(input: unknown): Task {
  const t = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const status = STATUSES.includes(t.status as TaskStatus) ? (t.status as TaskStatus) : "doing";
  const progressRaw = t.progress == null || t.progress === "" ? null : parseNum(t.progress);
  const hoursRaw = t.hours == null || t.hours === "" ? null : parseNum(t.hours);
  return {
    id: typeof t.id === "string" && t.id ? t.id : uid(),
    title: String(t.title == null ? "" : t.title),
    raw: String(t.raw == null ? "" : t.raw),
    status,
    category: String(t.category == null ? "" : t.category),
    progress: progressRaw == null ? null : clamp(progressRaw, 0, 100),
    hours: hoursRaw == null ? null : Math.max(0, hoursRaw),
    project: String(t.project == null ? "" : t.project),
    owner: String(t.owner == null ? "" : t.owner),
    blocker: String(t.blocker == null ? "" : t.blocker),
    nextStep: String(t.nextStep == null ? "" : t.nextStep),
    date: String(t.date == null ? "" : t.date),
    source: String(t.source == null ? "manual" : t.source),
    order: Number.isFinite(Number(t.order)) ? Number(t.order) : 0,
    checklist: sanitizeChecklist(t.checklist),
    futurePlans: sanitizeFuturePlans(t.futurePlans)
  };
}

export function sanitizeSettings(value: unknown): Settings {
  const s = Object.assign(clone(DEFAULT_SETTINGS), value && typeof value === "object" ? value : {});
  const out: Settings = {
    author: String(s.author || ""),
    role: String(s.role || ""),
    team: String(s.team || ""),
    defaultProject: String(s.defaultProject || ""),
    template: ["daily", "brief", "admin"].includes(s.template) ? s.template : "daily",
    theme: s.theme === "light" ? "light" : "dark",
    aiEnabled: Boolean(s.aiEnabled),
    aiUrl: String(s.aiUrl || DEFAULT_SETTINGS.aiUrl),
    aiModel: String(s.aiModel || DEFAULT_SETTINGS.aiModel),
    aiKey: String(s.aiKey || ""),
    dailyCapacity: (() => {
      const cap = parseNum(s.dailyCapacity, 8);
      return cap && cap > 0 ? cap : 8;
    })()
  };
  return out;
}

export function sanitizeRule(value: unknown): Rule {
  const r = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    id: typeof r.id === "string" && r.id ? r.id : uid("rule"),
    key: typeof r.key === "string" && r.key ? r.key : `custom-${uid("rule")}`,
    type: r.type === "linguistic" ? "linguistic" : "structural",
    title: String(r.title || "قانون بدون عنوان"),
    desc: String(r.desc || ""),
    enabled: r.enabled !== false,
    custom: Boolean(r.custom),
    config: r.config && typeof r.config === "object" ? clone(r.config as Record<string, unknown>) : {}
  };
}

export function sanitizeProject(value: unknown): Project | null {
  const p = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const name = normalizePersian(p.name == null ? "" : p.name, { keepPunctuation: true });
  if (!name) return null;
  return {
    id: typeof p.id === "string" && p.id ? p.id : uid("prj"),
    name,
    startDate: typeof p.startDate === "string" ? p.startDate : "",
    endDate: typeof p.endDate === "string" ? p.endDate : ""
  };
}

const EMPTY_COUNTS: ReportCounts = { done: 0, doing: 0, blocked: 0, planned: 0, totalHours: 0, tasks: 0 };

export function sanitizeHistoryItem(value: unknown): HistoryItem {
  const h = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const template = ["brief", "admin", "daily"].includes(String(h.template))
    ? (h.template as HistoryItem["template"])
    : String(h.title || "").startsWith("خلاصه")
      ? "brief"
      : "daily";
  return {
    id: typeof h.id === "string" && h.id ? h.id : uid("h"),
    key: String(h.key || ""),
    savedAt: String(h.savedAt || new Date().toISOString()),
    dateLabel: String(h.dateLabel || ""),
    title: String(h.title || "گزارش روزانه"),
    template,
    author: String(h.author || ""),
    role: String(h.role || ""),
    team: String(h.team || ""),
    project: String(h.project || ""),
    text: String(h.text || ""),
    markdown: String(h.markdown || ""),
    counts: (h.counts && typeof h.counts === "object" ? h.counts : EMPTY_COUNTS) as ReportCounts,
    tasks: Array.isArray(h.tasks) ? h.tasks.map(sanitizeTask) : []
  };
}

function buildProjects(value: unknown, tasks: Task[]): Project[] {
  const list: Project[] = [];
  const seen = new Set<string>();
  if (Array.isArray(value)) {
    value.forEach((item) => {
      const project = sanitizeProject(item);
      if (project && !seen.has(project.name)) {
        seen.add(project.name);
        list.push(project);
      }
    });
  }
  tasks.forEach((task) => {
    const name = normalizePersian(task.project || "", { keepPunctuation: true });
    if (name && !seen.has(name)) {
      seen.add(name);
      list.push({ id: uid("prj"), name, startDate: "", endDate: "" });
    }
  });
  return list;
}

/** داده‌ی ذخیره‌شده (ایدئال از نسخه‌ی استاتیک) را به شکل معتبر تبدیل می‌کند. */
export function sanitizeWorkspace(raw: unknown): WorkspaceData {
  const parsed = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const settings = sanitizeSettings(parsed.settings);
  const tasks = (Array.isArray(parsed.tasks) ? parsed.tasks : []).map(sanitizeTask);
  tasks.forEach((task, index) => {
    task.order = index;
  });

  const savedRules = (Array.isArray(parsed.rules) ? parsed.rules : []).map(sanitizeRule);
  let rules: Rule[];
  if (!savedRules.length) {
    rules = clone(DEFAULT_RULES);
  } else {
    const byKey = new Map(savedRules.map((rule) => [rule.key, rule]));
    rules = DEFAULT_RULES.map((rule) => (byKey.has(rule.key) ? byKey.get(rule.key)! : clone(rule)));
    savedRules.forEach((rule) => {
      if (!DEFAULT_RULES.some((defaultRule) => defaultRule.key === rule.key)) rules.push(rule);
    });
  }

  return {
    settings,
    tasks,
    projects: buildProjects(parsed.projects, tasks),
    rules,
    history: (Array.isArray(parsed.history) ? parsed.history : []).map(sanitizeHistoryItem).slice(0, 100),
    migratedFromLocal: Boolean(parsed.migratedFromLocal)
  };
}

/** آمار داشبورد از روی تسک‌ها — یک منبع حقیقت برای همه‌ی ویجت‌ها. */
export function workspaceStats(tasks: Task[]) {
  const valid = tasks.filter((task) => cleanTitle(task.title));
  const hours = valid.reduce((sum, task) => sum + (Number(task.hours) || 0), 0);
  return {
    total: valid.length,
    done: valid.filter((task) => task.status === "done").length,
    doing: valid.filter((task) => task.status === "doing").length,
    blocked: valid.filter((task) => task.status === "blocked").length,
    planned: valid.filter((task) => task.status === "planned").length,
    hours,
    projects: new Set(valid.map((task) => task.project).filter(Boolean)).size
  };
}
