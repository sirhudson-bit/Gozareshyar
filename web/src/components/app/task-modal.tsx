"use client";

import * as React from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea, FieldHint } from "@/components/ui/field";
import { STATUS } from "@/lib/engine/report";
import { faDigits, parseJalaliInput, jalaliISO, jalaliLabel, formatNum, parseNum } from "@/lib/fa";
import { sanitizeFuturePlans, uid } from "@/lib/workspace";
import { newTask } from "@/lib/engine/parse";
import type { Project, Task, TaskStatus } from "@/lib/types";

export function TaskModal({
  task,
  projects,
  defaultProject,
  onClose,
  onSave
}: {
  task: Task | null;
  projects: Project[];
  defaultProject: string;
  onClose: () => void;
  onSave: (task: Task) => void;
}) {
  const [draft, setDraft] = React.useState<Task | null>(task);

  React.useEffect(() => {
    setDraft(task ? { ...task } : null);
  }, [task]);

  if (!draft) return null;

  const patch = (value: Partial<Task>) => setDraft((current) => (current ? { ...current, ...value } : current));

  const dateValue = draft.date ? jalaliISO(parseJalaliInput(draft.date)) : "";

  return (
    <Dialog open={Boolean(task)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent size="md">
        <DialogHeader title={task && task.title ? "ویرایش تسک" : "تسک جدید"} description="هر فیلد خالی در گزارش نمایش داده نمی‌شود." />

        <div className="space-y-3">
          <div>
            <Label htmlFor="task-title">عنوان</Label>
            <Input
              id="task-title"
              autoFocus
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="مثلاً: پیاده‌سازی صفحه‌ی ورود"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="task-status">وضعیت</Label>
              <Select
                id="task-status"
                value={draft.status}
                onChange={(event) => patch({ status: event.target.value as TaskStatus })}
              >
                {(Object.keys(STATUS) as TaskStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {STATUS[key].label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="task-hours">ساعت</Label>
              <Input
                id="task-hours"
                inputMode="decimal"
                value={draft.hours ?? ""}
                onChange={(event) => patch({ hours: parseNum(event.target.value) })}
                placeholder="۲٫۵"
                className="numeric"
              />
            </div>
            <div>
              <Label htmlFor="task-progress">پیشرفت (٪)</Label>
              <Input
                id="task-progress"
                inputMode="numeric"
                value={draft.progress ?? ""}
                onChange={(event) => patch({ progress: parseNum(event.target.value) })}
                placeholder="۶۰"
                className="numeric"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-category">دسته‌بندی</Label>
              <Input
                id="task-category"
                value={draft.category}
                onChange={(event) => patch({ category: event.target.value })}
                placeholder="توسعه، رفع خطا، جلسه…"
                list="category-suggestions"
              />
              <datalist id="category-suggestions">
                {Array.from(new Set([...taskCategories(draft), "توسعه", "رفع خطا", "تست", "مستندسازی", "جلسه", "زیرساخت"])).map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            </div>
            <div>
              <Label htmlFor="task-owner">مسئول</Label>
              <Input id="task-owner" value={draft.owner} onChange={(event) => patch({ owner: event.target.value })} placeholder="نام همکار" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-project">پروژه</Label>
              <Select
                id="task-project"
                value={draft.project}
                onChange={(event) => patch({ project: event.target.value })}
              >
                <option value="">بدون پروژه</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.name}>
                    {project.name}
                  </option>
                ))}
                {defaultProject && !projects.some((project) => project.name === defaultProject) ? (
                  <option value={defaultProject}>{defaultProject}</option>
                ) : null}
              </Select>
            </div>
            <div>
              <Label htmlFor="task-date">تاریخ (شمسی)</Label>
              <Input
                id="task-date"
                dir="ltr"
                className="text-left numeric"
                value={dateValue}
                onChange={(event) => {
                  const parsed = parseJalaliInput(event.target.value);
                  patch({ date: parsed ? jalaliISO(parsed) : "" });
                }}
                placeholder="۱۴۰۵/۰۲/۱۵"
              />
              <FieldHint>{draft.date ? jalaliLabel(parseJalaliInput(draft.date), true, true) : "خالی بماند، تاریخ امروز در گزارش می‌آید."}</FieldHint>
            </div>
          </div>

          {draft.status === "blocked" || draft.blocker ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="task-blocker">مانع</Label>
                <Textarea
                  id="task-blocker"
                  value={draft.blocker}
                  onChange={(event) => patch({ blocker: event.target.value })}
                  className="min-h-[72px] text-[13px]"
                  placeholder="چه چیزی جلوی کار را گرفته؟"
                />
              </div>
              <div>
                <Label htmlFor="task-next">گام بعدی / راهکار</Label>
                <Textarea
                  id="task-next"
                  value={draft.nextStep}
                  onChange={(event) => patch({ nextStep: event.target.value })}
                  className="min-h-[72px] text-[13px]"
                  placeholder="چه اقدامی لازم است؟"
                />
              </div>
            </div>
          ) : null}

          {/* چک‌لیست */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label className="mb-0">چک‌لیست</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => patch({ checklist: [...draft.checklist, { id: uid("c"), text: "", done: false }] })}
              >
                <Plus className="h-3.5 w-3.5" />
                مورد
              </Button>
            </div>
            {draft.checklist.length ? (
              <ul className="space-y-1.5">
                {draft.checklist.map((item) => (
                  <li key={item.id} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={(event) =>
                        patch({
                          checklist: draft.checklist.map((entry) =>
                            entry.id === item.id ? { ...entry, done: event.target.checked } : entry
                          )
                        })
                      }
                      className="h-4 w-4 shrink-0 accent-[var(--brand)]"
                      aria-label="انجام شد"
                    />
                    <Input
                      value={item.text}
                      onChange={(event) =>
                        patch({
                          checklist: draft.checklist.map((entry) =>
                            entry.id === item.id ? { ...entry, text: event.target.value } : entry
                          )
                        })
                      }
                      className="h-9 text-[12.5px]"
                      placeholder="مورد چک‌لیست"
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => patch({ checklist: draft.checklist.filter((entry) => entry.id !== item.id) })}
                      aria-label="حذف مورد"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[12px] text-[var(--ink-4)]">چک‌لیستی ندارد.</p>
            )}
          </div>

          {/* برنامه‌های آینده */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label className="mb-0">برنامه‌های آینده</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  patch({
                    futurePlans: [
                      ...draft.futurePlans,
                      { id: uid("p"), text: "", date: "" }
                    ]
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                برنامه
              </Button>
            </div>
            {draft.futurePlans.length ? (
              <ul className="space-y-1.5">
                {draft.futurePlans.map((plan) => (
                  <li key={plan.id} className="flex items-center gap-1.5">
                    <Input
                      value={plan.text}
                      onChange={(event) =>
                        patch({
                          futurePlans: draft.futurePlans.map((entry) =>
                            entry.id === plan.id ? { ...entry, text: event.target.value } : entry
                          )
                        })
                      }
                      className="h-9 flex-1 text-[12.5px]"
                      placeholder="چه کاری، چه زمانی؟"
                    />
                    <Input
                      dir="ltr"
                      className="h-9 w-28 text-left text-[12px] numeric"
                      value={plan.date ? jalaliISO(parseJalaliInput(plan.date)) : ""}
                      onChange={(event) => {
                        const parsed = parseJalaliInput(event.target.value);
                        patch({
                          futurePlans: draft.futurePlans.map((entry) =>
                            entry.id === plan.id ? { ...entry, date: parsed ? jalaliISO(parsed) : "" } : entry
                          )
                        });
                      }}
                      placeholder="۱۴۰۵/۰۲/۱۵"
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => patch({ futurePlans: draft.futurePlans.filter((entry) => entry.id !== plan.id) })}
                      aria-label="حذف برنامه"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[12px] text-[var(--ink-4)]">برنامه‌ای ثبت نشده.</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const cleaned: Task = {
                ...draft,
                title: draft.title.trim(),
                checklist: draft.checklist.filter((item) => item.text.trim()),
                futurePlans: sanitizeFuturePlans(draft.futurePlans.filter((plan) => plan.text.trim()))
              };
              if (!cleaned.title) return;
              onSave(cleaned);
            }}
            disabled={!draft.title.trim()}
          >
            ذخیره
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function taskCategories(_task: Task): string[] {
  return [];
}

export function hoursLabel(value: number | null): string {
  if (value == null) return "";
  return `${formatNum(value)} ساعت (${faDigits(value)})`;
}
