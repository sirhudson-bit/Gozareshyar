"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Plus,
  Sparkles,
  Upload,
  Search,
  GripVertical,
  Trash2,
  ChevronDown,
  CheckSquare,
  Square,
  Copy,
  ArrowUp,
  ArrowDown,
  Loader2,
  Wand2
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, Input, Label, Select, Textarea, FieldHint } from "@/components/ui/field";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/app/workspace-provider";
import { parseQuickText, newTask } from "@/lib/engine/parse";
import { taskWarnings, STATUS, ruleOn, type EngineCtx } from "@/lib/engine/report";
import { cleanTitle, faDigits, formatNum, jalaliLabel, parseJalaliInput } from "@/lib/fa";
import { uid } from "@/lib/workspace";
import type { Task, TaskStatus } from "@/lib/types";
import { TaskModal } from "@/components/app/task-modal";
import { ImportDialog } from "@/components/app/import-dialog";
import { AiRewriteDialog } from "@/components/app/ai-rewrite-dialog";
import { cn } from "@/lib/utils";

const STATUS_ORDER: TaskStatus[] = ["done", "doing", "blocked", "planned"];

export function TasksPanel() {
  const { data, setData } = useWorkspace();
  const [quick, setQuick] = React.useState("");
  const [search, setSearch] = React.useState("");
  const searchParams = useSearchParams();
  // لینک‌های داشبورد با ?filter=blocked می‌آیند؛ مقدار نامعتبر به «همه» برمی‌گردد
  const filterParam = searchParams.get("filter");
  const initialFilter: "all" | TaskStatus =
    filterParam && ["done", "doing", "blocked", "planned"].includes(filterParam) ? (filterParam as TaskStatus) : "all";
  const [filter, setFilter] = React.useState<"all" | TaskStatus>(initialFilter);

  React.useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<Task | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);
  const [dragging, setDragging] = React.useState<string | null>(null);

  const tasks = data.tasks;
  const dupes = React.useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach((task) => {
      const key = cleanTitle(task.title);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [tasks]);

  const ctx: EngineCtx = { settings: data.settings, tasks, projects: data.projects, rules: data.rules };

  const counts = React.useMemo(() => {
    const base: Record<string, number> = { all: tasks.length, done: 0, doing: 0, blocked: 0, planned: 0 };
    tasks.forEach((task) => {
      base[task.status] += 1;
    });
    return base;
  }, [tasks]);

  const visible = React.useMemo(() => {
    const query = cleanTitle(search);
    return tasks.filter((task) => {
      if (filter !== "all" && task.status !== filter) return false;
      if (!query) return true;
      const haystack = `${task.title} ${task.category} ${task.project} ${task.owner} ${task.blocker}`;
      return cleanTitle(haystack).includes(query);
    });
  }, [tasks, filter, search]);

  const summary = React.useMemo(() => {
    const hours = tasks.reduce((sum, task) => sum + (Number(task.hours) || 0), 0);
    const attention = tasks.filter((task) => task.status === "blocked" || taskWarnings(data.rules, task, dupes).length > 0).length;
    return {
      total: tasks.length,
      done: counts.done || 0,
      hours,
      attention
    };
  }, [tasks, counts, data.rules, dupes]);

  function addQuick() {
    const text = quick.trim();
    if (!text) {
      toast.message("اول یک خط تسک بنویس.");
      return;
    }
    const created = parseQuickText(text, data.settings.defaultProject, "paste");
    if (!created.length) {
      toast.error("از این متن تسکی خوانده نشد.");
      return;
    }
    setData((draft) => ({
      ...draft,
      tasks: [...draft.tasks, ...created.map((task, index) => ({ ...task, order: draft.tasks.length + index }))]
    }));
    setQuick("");
    toast.success(`${faDigits(created.length)} تسک اضافه شد.`);
  }

  function updateTask(id: string, patch: Partial<Task>) {
    setData((draft) => ({
      ...draft,
      tasks: draft.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task))
    }));
  }

  function removeTask(id: string) {
    const victim = tasks.find((task) => task.id === id);
    if (!victim) return;
    setData((draft) => ({ ...draft, tasks: draft.tasks.filter((task) => task.id !== id) }));
    toast.message("تسک حذف شد.", {
      action: {
        label: "بازگردانی",
        onClick: () =>
          setData((draft) => ({ ...draft, tasks: [...draft.tasks, victim].map((task, index) => ({ ...task, order: index })) }))
      },
      duration: 6000
    });
  }

  function move(id: string, delta: number) {
    setData((draft) => {
      const index = draft.tasks.findIndex((task) => task.id === id);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= draft.tasks.length) return draft;
      const next = [...draft.tasks];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...draft, tasks: next.map((task, i) => ({ ...task, order: i })) };
    });
  }

  function onDrop(targetId: string) {
    if (!dragging || dragging === targetId) return;
    setData((draft) => {
      const from = draft.tasks.findIndex((task) => task.id === dragging);
      const to = draft.tasks.findIndex((task) => task.id === targetId);
      if (from < 0 || to < 0) return draft;
      const next = [...draft.tasks];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return { ...draft, tasks: next.map((task, i) => ({ ...task, order: i })) };
    });
    setDragging(null);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      {/* ---------------- ستون ورودی ---------------- */}
      <aside className="space-y-3">
        <section className="card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-[13.5px] font-extrabold">ورودی سریع</h2>
            <Badge>هر خط، یک تسک</Badge>
          </div>
          <Textarea
            value={quick}
            onChange={(event) => setQuick(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                event.preventDefault();
                addQuick();
              }
            }}
            placeholder={"پیاده‌سازی صفحه‌ی ورود — انجام شد — ۳ ساعت\nرفع خطای گزارش ماهانه — ۱٫۵ ساعت\nتست پرداخت — فردا\nمانع: دسترسی به محیط آزمایشی"}
            className="min-h-[124px] text-[13px] leading-7"
            aria-label="متن تسک‌ها"
          />
          <div className="mt-2.5 flex gap-2">
            <Button variant="primary" size="sm" onClick={addQuick} className="flex-1">
              <Plus className="h-4 w-4" />
              تبدیل به تسک
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" />
              فایل
            </Button>
          </div>
          <FieldHint>وضعیت، ساعت، درصد، پروژه، مسئول، مانع و گام بعدی خودکار جدا می‌شوند.</FieldHint>

          <div className="my-3 h-px bg-[var(--line)]" />

          <Button variant="soft" size="sm" className="w-full" onClick={() => setAiOpen(true)}>
            <Sparkles className="h-4 w-4" />
            بازنویسی هوشمند
          </Button>
        </section>

        <section className="card p-4">
          <h2 className="mb-2.5 text-[13px] font-extrabold">خلاصه‌ی امروز</h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "تسک‌ها", value: faDigits(summary.total) },
              { label: "انجام‌شده", value: faDigits(summary.done) },
              { label: "ساعت کار", value: formatNum(summary.hours) },
              { label: "نیازمند توجه", value: faDigits(summary.attention) }
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-[var(--surface-2)] px-2.5 py-2 text-center">
                <div className="text-[10.5px] text-[var(--ink-3)]">{item.label}</div>
                <div className="numeric mt-0.5 text-[15px] font-extrabold">{item.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 justify-start"
              onClick={() => {
                setData((draft) => ({
                  ...draft,
                  tasks: [newTask({ title: "تسک نمونه", status: "doing", hours: 1, project: draft.settings.defaultProject }), ...draft.tasks]
                }));
                toast.success("یک تسک نمونه اضافه شد.");
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              تسک نمونه
            </Button>
          </div>
          <p className="text-[11.5px] leading-6 text-[var(--ink-4)]">
            داده‌ها روی حساب خودت ذخیره می‌شوند و بین دستگاه‌ها همگام می‌مانند.
          </p>
        </section>
      </aside>

      {/* ---------------- فهرست تسک‌ها ---------------- */}
      <section className="min-w-0">
        <div className="card mb-3 flex flex-wrap items-center gap-2 p-2.5">
          <div className="relative min-w-[160px] flex-1">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-4)]" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجو در تسک‌ها"
              className="h-9 pr-9 text-[13px]"
              aria-label="جست‌وجو در تسک‌ها"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="صافی وضعیت">
            {(["all", ...STATUS_ORDER] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition-colors",
                  filter === key
                    ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "text-[var(--ink-3)] hover:bg-[var(--surface-2)]"
                )}
              >
                {key === "all" ? "همه" : STATUS[key].short}
                <span className="numeric mr-1 text-[10.5px] opacity-70">{faDigits(counts[key] ?? 0)}</span>
              </button>
            ))}
          </div>
          <Button variant="primary" size="icon" onClick={() => setEditing(newTask())} aria-label="افزودن تسک جدید">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {visible.length === 0 ? (
          <div className="card flex flex-col items-center justify-center px-5 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--ink-3)]">
              <Upload className="h-6 w-6" />
            </span>
            <h3 className="mt-3.5 text-[15px] font-extrabold">
              {tasks.length ? "چیزی با این صافی پیدا نشد." : "هنوز تسکی نداری؛ همین‌جا تایپ کن."}
            </h3>
            <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-[var(--ink-3)]">
              {tasks.length
                ? "صافی یا جست‌وجو را عوض کن."
                : "یک خط بنویس و «تبدیل به تسک» را بزن؛ یا فایل اکسل را وارد کن."}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {visible.map((task) => {
              const warnings = taskWarnings(data.rules, task, dupes);
              const expanded = openId === task.id;
              const meta = STATUS[task.status];
              return (
                <li
                  key={task.id}
                  draggable
                  onDragStart={() => setDragging(task.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => onDrop(task.id)}
                  className={cn(
                    "card overflow-hidden transition-shadow",
                    dragging === task.id && "opacity-60",
                    expanded && "shadow-md"
                  )}
                >
                  <div className="flex items-start gap-2 p-2.5 sm:p-3">
                    <span className="mt-1 cursor-grab text-[var(--ink-4)]" aria-hidden="true">
                      <GripVertical className="h-4 w-4" />
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          status: task.status === "done" ? "doing" : "done",
                          progress: task.status === "done" ? task.progress : 100
                        })
                      }
                      className="mt-0.5 text-[var(--ink-3)] hover:text-[var(--brand)]"
                      aria-label={task.status === "done" ? "برگرداندن به در حال انجام" : "علامت انجام‌شده"}
                    >
                      {task.status === "done" ? (
                        <CheckSquare className="h-4.5 w-4.5 text-[var(--ok)]" />
                      ) : (
                        <Square className="h-4.5 w-4.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        className="block w-full text-right"
                        onClick={() => setOpenId(expanded ? null : task.id)}
                        aria-expanded={expanded}
                      >
                        <span
                          className={cn(
                            "block text-[13.5px] font-semibold leading-6",
                            task.status === "done" && "text-[var(--ink-3)] line-through decoration-[var(--ink-4)]/50"
                          )}
                        >
                          {task.title || "بدون عنوان"}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--ink-3)]">
                          <span className="inline-flex items-center gap-1">
                            <span className={cn("h-1.5 w-1.5 rounded-full", {
                              "bg-[var(--ok)]": task.status === "done",
                              "bg-[var(--brand)]": task.status === "doing",
                              "bg-[var(--danger)]": task.status === "blocked",
                              "bg-[var(--warn)]": task.status === "planned"
                            })} />
                            {meta.label}
                          </span>
                          {task.hours ? <span className="numeric">{formatNum(task.hours)} ساعت</span> : null}
                          {task.progress != null && task.status !== "planned" ? (
                            <span className="numeric">{faDigits(task.progress)}٪</span>
                          ) : null}
                          {task.project ? <span className="truncate">پروژه: {task.project}</span> : null}
                          {task.checklist.length ? (
                            <span className="numeric">
                              چک‌لیست: {faDigits(task.checklist.filter((c) => c.done).length)} از {faDigits(task.checklist.length)}
                            </span>
                          ) : null}
                          {warnings.length ? <Badge tone="warn">{faDigits(warnings.length)} هشدار</Badge> : null}
                        </span>
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button variant="ghost" size="icon-sm" onClick={() => move(task.id, -1)} aria-label="بالا">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => move(task.id, 1)} aria-label="پایین">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setEditing(task)} aria-label="ویرایش">
                        <Wand2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeTask(task.id)}
                        aria-label="حذف"
                        className="hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setOpenId(expanded ? null : task.id)}
                        aria-label={expanded ? "بستن جزئیات" : "جزئیات"}
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
                      </Button>
                    </div>
                  </div>

                  {expanded ? (
                    <div className="border-t border-[var(--line)] bg-[var(--surface-2)] p-3 text-[12.5px]">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {warnings.length ? (
                          <div className="sm:col-span-2 rounded-lg bg-[color-mix(in_srgb,var(--warn)_14%,transparent)] px-3 py-2">
                            <div className="mb-1 font-bold text-[var(--warn)]">هشدارهای نگارشی</div>
                            <ul className="list-inside list-disc space-y-0.5">
                              {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                        {[
                          ["دسته‌بندی", task.category],
                          ["مسئول", task.owner],
                          ["مانع", task.blocker],
                          ["گام بعدی", task.nextStep],
                          ["تاریخ", task.date ? jalaliLabel(parseJalaliInput(task.date), false, true) : ""]
                        ]
                          .filter(([, value]) => value)
                          .map(([label, value]) => (
                            <div key={label as string} className="rounded-lg bg-[var(--surface)] px-2.5 py-1.5">
                              <span className="text-[10.5px] text-[var(--ink-4)]">{label}</span>
                              <div className="font-semibold">{value}</div>
                            </div>
                          ))}
                      </div>
                      <div className="mt-2 flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setEditing(task)}>
                          ویرایش کامل
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <TaskModal
        task={editing}
        projects={data.projects}
        defaultProject={data.settings.defaultProject}
        onClose={() => setEditing(null)}
        onSave={(task) => {
          setData((draft) => {
            const exists = draft.tasks.some((item) => item.id === task.id);
            return {
              ...draft,
              tasks: exists
                ? draft.tasks.map((item) => (item.id === task.id ? task : item))
                : [...draft.tasks, { ...task, order: draft.tasks.length }]
            };
          });
          setEditing(null);
          toast.success("تسک ذخیره شد.");
        }}
      />

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(imported) => {
          setData((draft) => ({
            ...draft,
            tasks: [...draft.tasks, ...imported.map((task, index) => ({ ...task, order: draft.tasks.length + index }))]
          }));
          setImportOpen(false);
          toast.success(`${faDigits(imported.length)} تسک وارد شد.`);
        }}
      />

      <AiRewriteDialog open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
