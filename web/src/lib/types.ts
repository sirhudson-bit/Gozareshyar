/* انواع داده‌ی مشترک بین سرور و کلاینت — شکل داده همان شکل نسخه‌ی استاتیک است
   تا مهاجرت داده‌ی کاربران قدیمی بدون تبدیل انجام شود. */

export type TaskStatus = "done" | "doing" | "blocked" | "planned";

export type ChecklistItem = { id: string; text: string; done: boolean };
export type FuturePlan = { id: string; text: string; date: string };

export type Task = {
  id: string;
  title: string;
  raw: string;
  status: TaskStatus;
  category: string;
  progress: number | null;
  hours: number | null;
  project: string;
  owner: string;
  blocker: string;
  nextStep: string;
  date: string;
  source: string;
  order: number;
  checklist: ChecklistItem[];
  futurePlans: FuturePlan[];
};

export type Project = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
};

export type Rule = {
  id: string;
  key: string;
  type: "structural" | "linguistic";
  title: string;
  desc: string;
  enabled: boolean;
  custom: boolean;
  config: Record<string, unknown>;
};

export type Settings = {
  author: string;
  role: string;
  team: string;
  defaultProject: string;
  template: "daily" | "brief" | "admin";
  theme: "dark" | "light";
  aiEnabled: boolean;
  aiUrl: string;
  aiModel: string;
  aiKey: string;
  dailyCapacity: number;
};

export type HistoryItem = {
  id: string;
  key: string;
  savedAt: string;
  dateLabel: string;
  title: string;
  template: "daily" | "brief" | "admin";
  author: string;
  role: string;
  team: string;
  project: string;
  text: string;
  markdown: string;
  counts: ReportCounts;
  tasks: Task[];
};

export type WorkspaceData = {
  settings: Settings;
  tasks: Task[];
  projects: Project[];
  rules: Rule[];
  history: HistoryItem[];
  migratedFromLocal?: boolean;
};

export type ReportCounts = {
  done: number;
  doing: number;
  blocked: number;
  planned: number;
  totalHours: number;
  tasks: number;
};

export type ReportItem = {
  taskId: string;
  title: string;
  details: string[];
  blocker: string;
  solution?: string;
  status: TaskStatus | "extra";
  extra?: boolean;
};

export type ReportSection = {
  key: string;
  title: string;
  emoji: string;
  items?: ReportItem[];
  groups?: { key: string; title: string; items: ReportItem[] }[];
  paragraphs?: string[];
  bullet?: boolean;
  numbered?: boolean;
};

export type Report = {
  template: "daily" | "brief" | "admin";
  title: string;
  dateLabel: string;
  jdate: { jy: number; jm: number; jd: number };
  metaParts: { label: string; value: string; strong?: boolean }[];
  metaText: string;
  intro?: string;
  sections: ReportSection[];
  counts: ReportCounts;
  warnings: { taskId: string; messages: string[] }[];
  totalHours: number;
  empty: boolean;
  text: string;
  markdown: string;
};

export type SessionUser = {
  id: string;
  phone: string;
  name: string;
  role: "USER" | "ADMIN";
  aiAccessUntil: string | null;
  aiTrialStartedAt: string | null;
  aiBlocked: boolean;
  createdAt: string;
};
