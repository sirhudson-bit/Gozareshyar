"use client";

import * as React from "react";
import type { Task, TaskStatus, WorkspaceData } from "@/lib/types";
import type { WorkspaceContextValue } from "@/components/app/workspace-provider";
import { uid } from "@/lib/workspace";
import { faDigits } from "@/lib/fa";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  X,
  ClipboardPaste,
  ListChecks,
  FolderPlus,
  Wand2,
  Eye,
  Loader2,
  CircleAlert
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, Textarea } from "@/components/ui/field";
import { parseQuickText } from "@/lib/engine/parse";
import { STATUS } from "@/lib/engine/report";

/* ───────────────────────── ویزارد ۴ مرحله‌ای ساخت گزارش ─────────────────────────
   ۱) مشخصات گزارش  ۲) تسک‌ها  ۳) بازبینی/هشدار  ۴) خروجی
   داده روی همان WorkspaceProvider ذخیره می‌شود، پس گزارش فوراً در میز کار هم دیده می‌شود.
──────────────────────────────────────────────────────────────────────────────── */

type StepKey = "meta" | "tasks" | "review" | "output";

const STEPS: { key: StepKey; title: string; caption: string; icon: React.ElementType }[] = [
  { key: "meta", title: "مشخصات", caption: "تاریخ، پروژه و نویسنده", icon: UserIcon },
  { key: "tasks", title: "تسک‌ها", caption: "هر خط یک کار", icon: ListChecks },
  { key: "review", title: "بازبینی", caption: "هشدارها و دسته‌بندی", icon: CircleAlert },
  { key: "output", title: "خروجی", caption: "متن و پیش‌نمایش", icon: Eye }
];

function UserIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={props.className}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 20c.6-3.4 3.3-5.4 6.5-5.4s5.9 2 6.5 5.4" />
    </svg>
  );
}

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "done", label: "انجام شد" },
  { value: "doing", label: "در حال انجام" },
  { value: "blocked", label: "متوقف / مانع" },
  { value: "planned", label: "برنامه‌ریزی‌شده" }
];

type DraftTask = { key: string; title: string; status: TaskStatus; hours: string; progress: string; project: string };

export function ReportWizard({ workspace }: { workspace: WorkspaceContextValue }) {
  const { data, setData } = workspace;
  const [step, setStep] = React.useState<StepKey>("meta");
  const [done, setDone] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // مرحله ۱
  const [author, setAuthor] = React.useState(data.settings.author);
  const [role, setRole] = React.useState(data.settings.role);
  const [team, setTeam] = React.useState(data.settings.team);
  const [project, setProject] = React.useState(data.settings.defaultProject);
  const [dateLabel, setDateLabel] = React.useState("");
  const [template, setTemplate] = React.useState<"daily" | "brief" | "admin">(data.settings.template);

  // مرحله ۲
  const [bulk, setBulk] = React.useState("");
  const [drafts, setDrafts] = React.useState<DraftTask[]>(() =>
    data.tasks.slice(0, 50).map((task) => ({
      key: task.id,
      title: task.title,
      status: task.status,
      hours: task.hours != null ? String(task.hours) : "",
      progress: task.progress != null ? String(task.progress) : "",
      project: task.project || ""
    }))
  );
  const [newTitle, setNewTitle] = React.useState("");

  const stepIndex = STEPS.findIndex((entry) => entry.key === step);
  const next = STEPS[Math.min(STEPS.length - 1, stepIndex + 1)]?.key ?? "output";
  const prev = STEPS[Math.max(0, stepIndex - 1)]?.key ?? "meta";

  const validDrafts = drafts.filter((draft) => draft.title.trim());
  const ready = validDrafts.length > 0;

  function addBulk() {
    const parsed = parseQuickText(bulk, project, "wizard");
    if (!parsed.length) return;
    setDrafts((current) => [
      ...current,
      ...parsed.map((task) => ({
        key: uid("wz"),
        title: task.title,
        status: task.status,
        hours: task.hours != null ? String(task.hours) : "",
        progress: task.progress != null ? String(task.progress) : "",
        project: task.project || project
      }))
    ]);
    setBulk("");
  }

  function addOne() {
    const title = newTitle.trim();
    if (!title) return;
    setDrafts((current) => [
      ...current,
      { key: uid("wz"), title, status: "doing", hours: "", progress: "", project }
    ]);
    setNewTitle("");
  }

  /** ثبت نهایی: تسک‌ها به workspace اضافه می‌شوند و گزارش در همان میز کار ساخته می‌شود. */
  async function commit() {
    setBusy(true);
    try {
      setData((current: WorkspaceData) => {
        const existingTitles = new Set(current.tasks.map((task) => task.title.trim()));
        const fresh: Task[] = validDrafts
          .filter((draft) => !existingTitles.has(draft.title.trim()))
          .map((draft, index) => ({
            id: uid("t"),
            title: draft.title.trim(),
            raw: draft.title.trim(),
            status: draft.status,
            category: "",
            progress: draft.progress ? Number(draft.progress) : null,
            hours: draft.hours ? Number(draft.hours) : null,
            project: draft.project || project,
            owner: "",
            blocker: "",
            nextStep: "",
            date: dateLabel,
            source: "wizard",
            order: current.tasks.length + index,
            checklist: [],
            futurePlans: []
          }));

        return {
          ...current,
          settings: {
            ...current.settings,
            author,
            role,
            team,
            defaultProject: project,
            template
          },
          projects:
            project && !current.projects.some((entry) => entry.name === project)
              ? [...current.projects, { id: uid("p"), name: project, startDate: "", endDate: "" }]
              : current.projects,
          tasks: [...current.tasks, ...fresh]
        };
      });
      setDone(true);
      setStep("output");
    } finally {
      setBusy(false);
    }
  }

  const stepBadge = (
    <div className="flex items-center gap-1">
      {STEPS.map((entry, index) => (
        <React.Fragment key={entry.key}>
          <button
            type="button"
            onClick={() => setStep(entry.key)}
            aria-current={entry.key === step ? "step" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
              entry.key === step
                ? "bg-[var(--brand)] text-[var(--brand-ink)]"
                : index < stepIndex
                  ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                  : "bg-[var(--surface-3)] text-[var(--ink-4)]"
            )}
          >
            <span className="grid h-4 w-4 place-items-center rounded-full bg-black/10 text-[9px]">
              {index < stepIndex ? <Check className="h-2.5 w-2.5" /> : faDigits(index + 1)}
            </span>
            <span className="hidden sm:inline">{entry.title}</span>
          </button>
          {index < STEPS.length - 1 ? <span className="h-px w-3 bg-[var(--line)]" /> : null}
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-[900px] px-3 py-5 sm:px-5">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="kicker">ویزارد گزارش</p>
          <h1 className="display-2 mt-0.5">چهار قدم تا گزارش آمادهٔ ارسال</h1>
          <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
            {STEPS[stepIndex]?.caption} · مرحلهٔ {faDigits(stepIndex + 1)} از {faDigits(STEPS.length)}
          </p>
        </div>
        {stepBadge}
      </header>

      <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
        <div
          className="h-full rounded-full bg-[var(--brand)] transition-[width] duration-300"
          style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="mt-4 space-y-3">
        {/* ── ۱ ── */}
        {step === "meta" ? (
          <section className="card p-4 sm:p-5">
            <h2 className="mb-3 text-[14px] font-extrabold">این گزارش مال کیست؟</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="wz-author">نام و نام خانوادگی</Label>
                <Input id="wz-author" value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="مثلاً سارا محمدی" />
              </div>
              <div>
                <Label htmlFor="wz-role">نقش</Label>
                <Input id="wz-role" value={role} onChange={(event) => setRole(event.target.value)} placeholder="برنامه‌نویس ارشد" />
              </div>
              <div>
                <Label htmlFor="wz-team">تیم / واحد</Label>
                <Input id="wz-team" value={team} onChange={(event) => setTeam(event.target.value)} placeholder="تیم محصول" />
              </div>
              <div>
                <Label htmlFor="wz-date">تاریخ گزارش</Label>
                <Input id="wz-date" value={dateLabel} onChange={(event) => setDateLabel(event.target.value)} placeholder="امروز" dir="ltr" className="text-left" />
                <FieldHint>خالی بگذار تا «امروز» محاسبه شود.</FieldHint>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="wz-project">پروژهٔ اصلی</Label>
                <Input id="wz-project" value={project} onChange={(event) => setProject(event.target.value)} placeholder="سامانهٔ داخلی" />
              </div>
            </div>

            <div className="mt-4">
              <Label>قالب گزارش</Label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { value: "daily" as const, label: "روزانه", hint: "بخش‌بندی بر اساس وضعیت" },
                  { value: "brief" as const, label: "خلاصه", hint: "کوتاه برای مدیر" },
                  { value: "admin" as const, label: "اداری", hint: "رسمی با جزئیات" }
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTemplate(option.value)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-right transition-colors",
                      template === option.value ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--line)] hover:bg-[var(--surface-2)]"
                    )}
                  >
                    <span className="block text-[12.5px] font-bold">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] text-[var(--ink-3)]">{option.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* ── ۲ ── */}
        {step === "tasks" ? (
          <section className="space-y-3">
            <div className="card p-4 sm:p-5">
              <h2 className="mb-1 text-[14px] font-extrabold">تسک‌ها را بریز</h2>
              <p className="mb-3 text-[11.5px] text-[var(--ink-3)]">
                هر خط یک تسک؛ الگو: عنوان — وضعیت — ساعت — ۶۰٪ — پروژه: نام
              </p>
              <Textarea
                value={bulk}
                onChange={(event) => setBulk(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    addBulk();
                  }
                }}
                rows={5}
                placeholder={"پیاده‌سازی فرم ورود — انجام شد — ۳ ساعت\nتست پرداخت — در حال انجام — ۴۰٪"}
                className="font-[inherit] text-[12.5px] leading-7"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <FieldHint>Ctrl+Enter برای افزودن گروهی</FieldHint>
                <Button size="sm" variant="soft" onClick={addBulk} disabled={!bulk.trim()}>
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  افزودن به فهرست
                </Button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <Input
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addOne();
                    }
                  }}
                  placeholder="یک تسک تکی…"
                />
                <Button size="sm" variant="secondary" onClick={addOne} disabled={!newTitle.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  افزودن
                </Button>
              </div>
            </div>

            <div className="card p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[13px] font-extrabold">
                  فهرست تسک‌ها <Badge tone="brand">{faDigits(validDrafts.length)}</Badge>
                </h3>
                {drafts.length ? (
                  <Button size="sm" variant="ghost" className="text-[var(--danger)]" onClick={() => setDrafts([])}>
                    پاک کردن همه
                  </Button>
                ) : null}
              </div>

              {drafts.length ? (
                <ul className="space-y-1.5">
                  {drafts.map((draft, index) => (
                    <li key={draft.key} className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                      <div className="flex items-start gap-2">
                        <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[var(--surface-3)] text-[10px] font-bold">
                          {faDigits(index + 1)}
                        </span>
                        <Input
                          value={draft.title}
                          onChange={(event) =>
                            setDrafts((current) =>
                              current.map((entry) => (entry.key === draft.key ? { ...entry, title: event.target.value } : entry))
                            )
                          }
                          className="h-8 flex-1 text-[12.5px]"
                        />
                        <button
                          type="button"
                          onClick={() => setDrafts((current) => current.filter((entry) => entry.key !== draft.key))}
                          className="mt-1 rounded-md p-1 text-[var(--ink-4)] hover:bg-[var(--surface-3)] hover:text-[var(--danger)]"
                          aria-label="حذف"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5 pr-7 sm:grid-cols-4">
                        <select
                          value={draft.status}
                          onChange={(event) =>
                            setDrafts((current) =>
                              current.map((entry) =>
                                entry.key === draft.key ? { ...entry, status: event.target.value as TaskStatus } : entry
                              )
                            )
                          }
                          className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
                          aria-label="وضعیت"
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <input
                          value={draft.hours}
                          onChange={(event) =>
                            setDrafts((current) =>
                              current.map((entry) => (entry.key === draft.key ? { ...entry, hours: event.target.value } : entry))
                            )
                          }
                          placeholder="ساعت"
                          inputMode="decimal"
                          className="numeric rounded-lg border border-[var(--line)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
                        />
                        <input
                          value={draft.progress}
                          onChange={(event) =>
                            setDrafts((current) =>
                              current.map((entry) => (entry.key === draft.key ? { ...entry, progress: event.target.value } : entry))
                            )
                          }
                          placeholder="٪"
                          inputMode="numeric"
                          className="numeric rounded-lg border border-[var(--line)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
                        />
                        <input
                          value={draft.project}
                          onChange={(event) =>
                            setDrafts((current) =>
                              current.map((entry) => (entry.key === draft.key ? { ...entry, project: event.target.value } : entry))
                            )
                          }
                          placeholder="پروژه"
                          className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-1.5 py-1 text-[11px]"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl bg-[var(--surface-2)] px-3 py-6 text-center text-[12px] text-[var(--ink-4)]">
                  هنوز تسکی نداری. خط‌ها را بالا بریز یا یکی‌یکی اضافه کن.
                </p>
              )}
            </div>
          </section>
        ) : null}

        {/* ── ۳ ── */}
        {step === "review" ? (
          <section className="card p-4 sm:p-5">
            <h2 className="mb-1 text-[14px] font-extrabold">قبل از ساخت، یک نگاه</h2>
            <p className="mb-3 text-[11.5px] text-[var(--ink-3)]">آمار و هشدارهای خودکار روی همین تسک‌ها.</p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((option) => {
                const count = validDrafts.filter((draft) => draft.status === option.value).length;
                return (
                  <div key={option.value} className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
                    <div className="text-[10.5px] text-[var(--ink-3)]">{STATUS[option.value].label}</div>
                    <div className="numeric mt-0.5 text-[18px] font-extrabold">{faDigits(count)}</div>
                  </div>
                );
              })}
            </div>

            {validDrafts.filter((draft) => draft.status === "blocked").length ? (
              <div className="mt-3 rounded-xl border border-[var(--warn)]/40 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] p-3 text-[11.5px] leading-6">
                <b>{faDigits(validDrafts.filter((draft) => draft.status === "blocked").length)} تسک متوقف</b> داری؛
                در گزارش بخش «موانع» ساخته می‌شود. اگر مانع مشخصی داری، در میز کار روی همان تسک بنویس.
              </div>
            ) : null}

            {!validDrafts.some((draft) => draft.hours) ? (
              <div className="mt-2 rounded-xl bg-[var(--surface-2)] p-3 text-[11.5px] leading-6 text-[var(--ink-3)]">
                ساعتی ثبت نشده؛ جمع ساعت در خروجی صفر می‌ماند. برای گزارش دقیق‌تر، برای هر تسک ساعت بنویس.
              </div>
            ) : null}

            <ul className="mt-3 space-y-1">
              {validDrafts.map((draft, index) => (
                <li key={draft.key} className="flex items-center gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[12px]">
                  <span className="numeric text-[10px] text-[var(--ink-4)]">{faDigits(index + 1)}</span>
                  <span className="flex-1 truncate">{draft.title}</span>
                  <Badge tone={draft.status === "done" ? "ok" : draft.status === "blocked" ? "warn" : "neutral"}>
                    {STATUS[draft.status].label}
                  </Badge>
                  {draft.hours ? <span className="numeric text-[10.5px] text-[var(--ink-4)]">{faDigits(draft.hours)} ساعت</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* ── ۴ ── */}
        {step === "output" ? (
          <section className="card p-4 sm:p-5">
            {done ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-[color-mix(in_srgb,var(--ok)_18%,transparent)] text-[var(--ok)]">
                  <Check className="h-6 w-6" />
                </span>
                <h2 className="text-[15px] font-extrabold">گزارش آماده شد</h2>
                <p className="max-w-md text-[12px] leading-6 text-[var(--ink-3)]">
                  تسک‌ها به میز کار اضافه شدند و گزارش با قالب انتخابی ساخته می‌شود. برای دیدن متن نهایی و خروجی اکسل/مارک‌داون
                  به «گزارش و خروجی» برو.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <a href="/app?tab=preview" className="rounded-xl bg-[var(--brand)] px-4 py-2 text-[12.5px] font-bold text-[var(--brand-ink)]">
                    دیدن گزارش
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setDone(false);
                      setStep("meta");
                      setDrafts([]);
                    }}
                    className="rounded-xl border border-[var(--line)] px-4 py-2 text-[12.5px] font-bold"
                  >
                    گزارش تازه
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-[14px] font-extrabold">خلاصهٔ پیش از ساخت</h2>
                <div className="grid gap-2 text-[12px] sm:grid-cols-2">
                  <SummaryRow label="نویسنده" value={author || "—"} />
                  <SummaryRow label="نقش" value={role || "—"} />
                  <SummaryRow label="تیم" value={team || "—"} />
                  <SummaryRow label="پروژه" value={project || "—"} />
                  <SummaryRow label="قالب" value={template === "daily" ? "روزانه" : template === "brief" ? "خلاصه" : "اداری"} />
                  <SummaryRow label="تعداد تسک" value={faDigits(validDrafts.length)} />
                </div>
                {!ready ? (
                  <p className="rounded-xl border border-[var(--warn)]/40 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] px-3 py-2 text-[12px]">
                    حداقل یک تسک لازم است. به مرحلهٔ «تسک‌ها» برگرد.
                  </p>
                ) : null}
                <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-2)] p-3 text-[11.5px] leading-6 text-[var(--ink-3)]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                  <span>
                    اگر هوش مصنوعی فعال باشد، در کارت گزارش دکمهٔ «بازنویسی هوشمند» هم داری؛ این ویزارد دستی است و به اعتبار شما
                    دست نمی‌زند.
                  </span>
                </div>
                <div className="flex justify-end">
                  <Button variant="primary" onClick={commit} disabled={!ready || busy}>
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    ساخت گزارش و افزودن به میز کار
                  </Button>
                </div>
              </div>
            )}
          </section>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => setStep(prev)} disabled={stepIndex === 0}>
          <ArrowRight className="h-3.5 w-3.5" />
          مرحلهٔ قبل
        </Button>
        {step !== "output" ? (
          <Button variant="primary" size="sm" onClick={() => setStep(next)} disabled={step === "tasks" && !ready}>
            مرحلهٔ بعد
            <ArrowLeft className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-2.5 py-1.5">
      <span className="text-[11.5px] text-[var(--ink-3)]">{label}</span>
      <span className="truncate font-semibold">{value}</span>
    </div>
  );
}
