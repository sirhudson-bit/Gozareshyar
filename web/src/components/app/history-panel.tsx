"use client";

import * as React from "react";
import { toast } from "sonner";
import { Search, Copy, Trash2, RotateCcw, Download, Upload, FolderPlus, Pencil, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/app/workspace-provider";
import { cleanTitle, faDigits, formatNum, jalaliDisplayFromISO, jalaliISO, parseJalaliInput } from "@/lib/fa";
import { sanitizeWorkspace, uid, workspaceStats } from "@/lib/workspace";
import type { HistoryItem, Project } from "@/lib/types";

export function HistoryPanel() {
  const { data, setData } = useWorkspace();
  const [query, setQuery] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState<HistoryItem | null>(null);

  const filtered = data.history.filter((item) => {
    const value = cleanTitle(query);
    if (!value) return true;
    return cleanTitle(`${item.title} ${item.text} ${item.author}`).includes(value);
  });

  function restore(item: HistoryItem, mode: "replace" | "append") {
    setData((draft) => ({
      ...draft,
      tasks: mode === "replace" ? item.tasks : [...draft.tasks, ...item.tasks.map((task) => ({ ...task, id: uid() }))]
    }));
    toast.success(mode === "replace" ? "تسک‌های گزارش بازیابی شدند." : "تسک‌ها به فهرست اضافه شدند.");
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0">
        <div className="card mb-3 flex items-center gap-2 p-2.5">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-4)]" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجو در تاریخچه"
              className="h-9 pr-9 text-[13px]"
              aria-label="جست‌وجو در تاریخچه"
            />
          </div>
          <Badge>{faDigits(data.history.length)} گزارش</Badge>
        </div>

        {filtered.length === 0 ? (
          <div className="card px-5 py-14 text-center">
            <p className="text-[13px] font-bold">تاریخچه خالی است.</p>
            <p className="mt-1 text-[12px] text-[var(--ink-3)]">از تب «گزارش و خروجی» گزارش را ذخیره کن تا اینجا بماند.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((item) => (
              <li key={item.id} className="card p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-bold">{item.title}</span>
                      <Badge>{item.template === "brief" ? "خلاصه" : item.template === "admin" ? "اداری" : "روزانه"}</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--ink-3)]">
                      <span>{item.dateLabel}</span>
                      <span className="numeric">
                        {faDigits(item.counts?.tasks || 0)} تسک
                      </span>
                      {item.author ? <span>نویسنده: {item.author}</span> : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="کپی متن"
                      onClick={async () => {
                        await navigator.clipboard.writeText(item.text);
                        toast.success("کپی شد.");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => restore(item, "replace")} className="text-[11.5px]">
                      <RotateCcw className="h-3.5 w-3.5" />
                      بازیابی
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => restore(item, "append")} className="text-[11.5px]">
                      افزودن
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="حذف"
                      className="hover:text-[var(--danger)]"
                      onClick={() => setConfirmDelete(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-[11.5px] font-semibold text-[var(--brand)]">دیدن متن</summary>
                  <pre className="paper mt-2 max-h-52 overflow-auto whitespace-pre-wrap p-3 text-[11.5px] leading-6 font-[inherit]">
                    {item.text}
                  </pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside className="space-y-3">
        <section className="card p-4">
          <h2 className="mb-2.5 text-[13px] font-extrabold">هویت گزارش</h2>
          <SettingsFields />
        </section>
        <ProjectsCard />
        <BackupCard />
      </aside>

      <Dialog open={Boolean(confirmDelete)} onOpenChange={(open) => (!open ? setConfirmDelete(null) : undefined)}>
        <DialogContent size="sm">
          <DialogHeader title="حذف گزارش" description="این گزارش از تاریخچه پاک می‌شود؛ تسک‌های فعلی دست‌نخورده می‌مانند." />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
              انصراف
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!confirmDelete) return;
                setData((draft) => ({ ...draft, history: draft.history.filter((entry) => entry.id !== confirmDelete.id) }));
                setConfirmDelete(null);
                toast.success("حذف شد.");
              }}
            >
              حذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsFields() {
  const { data, setData } = useWorkspace();
  const settings = data.settings;
  const patch = (value: Partial<typeof settings>) =>
    setData((draft) => ({ ...draft, settings: { ...draft.settings, ...value } }));

  return (
    <div className="space-y-2.5">
      <div>
        <Label htmlFor="author">نام نویسنده</Label>
        <Input id="author" value={settings.author} onChange={(event) => patch({ author: event.target.value })} placeholder="نام و نام خانوادگی" className="h-9 text-[13px]" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="role">سمت</Label>
          <Input id="role" value={settings.role} onChange={(event) => patch({ role: event.target.value })} className="h-9 text-[13px]" />
        </div>
        <div>
          <Label htmlFor="team">تیم</Label>
          <Input id="team" value={settings.team} onChange={(event) => patch({ team: event.target.value })} className="h-9 text-[13px]" />
        </div>
      </div>
      <div>
        <Label htmlFor="defaultProject">پروژه‌ی پیش‌فرض</Label>
        <Select id="defaultProject" value={settings.defaultProject} onChange={(event) => patch({ defaultProject: event.target.value })} className="h-9 text-[13px]">
          <option value="">بدون پروژه</option>
          {data.projects.map((project) => (
            <option key={project.id} value={project.name}>
              {project.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="capacity">ظرفیت روزانه (ساعت)</Label>
        <Input
          id="capacity"
          inputMode="numeric"
          value={settings.dailyCapacity}
          onChange={(event) => {
            const value = Number(event.target.value.replace(/[^\d]/g, ""));
            patch({ dailyCapacity: Number.isFinite(value) && value > 0 ? value : 8 });
          }}
          className="h-9 text-[13px] numeric"
        />
      </div>
    </div>
  );
}

function ProjectsCard() {
  const { data, setData } = useWorkspace();
  const [editing, setEditing] = React.useState<Project | null>(null);

  function remove(project: Project) {
    setData((draft) => ({
      ...draft,
      projects: draft.projects.filter((item) => item.id !== project.id),
      tasks: draft.tasks.map((task) => (task.project === project.name ? { ...task, project: "" } : task)),
      settings: draft.settings.defaultProject === project.name ? { ...draft.settings, defaultProject: "" } : draft.settings
    }));
    toast.success("پروژه حذف شد.");
  }

  return (
    <section className="card p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[13px] font-extrabold">پروژه‌ها</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setEditing({ id: uid("prj"), name: "", startDate: "", endDate: "" })}
        >
          <FolderPlus className="h-3.5 w-3.5" />
          جدید
        </Button>
      </div>
      {data.projects.length ? (
        <ul className="space-y-1.5">
          {data.projects.map((project) => {
            const count = data.tasks.filter((task) => task.project === project.name).length;
            return (
              <li key={project.id} className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold">{project.name}</div>
                  <div className="text-[10.5px] text-[var(--ink-4)]">
                    {faDigits(count)} تسک
                    {project.startDate || project.endDate
                      ? ` · ${project.startDate ? jalaliDisplayFromISO(project.startDate) : "…"} تا ${project.endDate ? jalaliDisplayFromISO(project.endDate) : "…"}`
                      : ""}
                  </div>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(project)} aria-label="ویرایش">
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon-sm" className="hover:text-[var(--danger)]" onClick={() => remove(project)} aria-label="حذف">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-[11.5px] text-[var(--ink-4)]">پروژه‌ای ثبت نشده است.</p>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (!open ? setEditing(null) : undefined)}>
        <DialogContent size="sm">
          <DialogHeader title={editing && data.projects.some((item) => item.id === editing.id) ? "ویرایش پروژه" : "پروژه‌ی جدید"} />
          {editing ? (
            <div className="space-y-3">
              <div>
                <Label htmlFor="project-name">نام پروژه</Label>
                <Input
                  id="project-name"
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="project-start">شروع</Label>
                  <Input
                    id="project-start"
                    dir="ltr"
                    className="text-left numeric text-[12.5px]"
                    value={editing.startDate ? jalaliISO(parseJalaliInput(editing.startDate)) : ""}
                    onChange={(event) => {
                      const parsed = parseJalaliInput(event.target.value);
                      setEditing({ ...editing, startDate: parsed ? jalaliISO(parsed) : "" });
                    }}
                    placeholder="۱۴۰۵/۰۱/۰۱"
                  />
                </div>
                <div>
                  <Label htmlFor="project-end">پایان</Label>
                  <Input
                    id="project-end"
                    dir="ltr"
                    className="text-left numeric text-[12.5px]"
                    value={editing.endDate ? jalaliISO(parseJalaliInput(editing.endDate)) : ""}
                    onChange={(event) => {
                      const parsed = parseJalaliInput(event.target.value);
                      setEditing({ ...editing, endDate: parsed ? jalaliISO(parsed) : "" });
                    }}
                    placeholder="۱۴۰۵/۰۶/۳۱"
                  />
                </div>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
            <Button
              variant="primary"
              disabled={!editing?.name.trim()}
              onClick={() => {
                if (!editing) return;
                const name = editing.name.trim();
                if (editing.startDate && editing.endDate && editing.endDate < editing.startDate) {
                  toast.error("پایان نباید قبل از شروع باشد.");
                  return;
                }
                setData((draft) => {
                  const exists = draft.projects.some((item) => item.id === editing.id);
                  const previous = draft.projects.find((item) => item.id === editing.id);
                  return {
                    ...draft,
                    projects: exists
                      ? draft.projects.map((item) => (item.id === editing.id ? { ...editing, name } : item))
                      : [...draft.projects, { ...editing, name }],
                    tasks:
                      previous && previous.name !== name
                        ? draft.tasks.map((task) => (task.project === previous.name ? { ...task, project: name } : task))
                        : draft.tasks,
                    settings:
                      previous && previous.name !== name && draft.settings.defaultProject === previous.name
                        ? { ...draft.settings, defaultProject: name }
                        : draft.settings
                  };
                });
                setEditing(null);
                toast.success("پروژه ذخیره شد.");
              }}
            >
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function BackupCard() {
  const { data, setData } = useWorkspace();
  const [importing, setImporting] = React.useState(false);
  const stats = workspaceStats(data.tasks);

  function exportBackup() {
    const payload = {
      app: "gozaresh-yar",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: data.settings,
      tasks: data.tasks,
      projects: data.projects,
      rules: data.rules,
      history: data.history
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `gozareshyar-backup-${jalaliISO(new Date().getMonth() >= 0 ? { jy: 1405, jm: 1, jd: 1 } : { jy: 1405, jm: 1, jd: 1 })}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    toast.success("پشتیبان دانلود شد.");
  }

  return (
    <section className="card p-4">
      <h2 className="mb-2 text-[13px] font-extrabold">داده و پشتیبان</h2>
      <div className="mb-2.5 grid grid-cols-3 gap-1.5 text-center">
        {[
          { label: "تسک", value: stats.total },
          { label: "پروژه", value: stats.projects },
          { label: "گزارش", value: data.history.length }
        ].map((item) => (
          <div key={item.label} className="rounded-lg bg-[var(--surface-2)] py-1.5">
            <div className="text-[10px] text-[var(--ink-4)]">{item.label}</div>
            <div className="numeric text-[12.5px] font-extrabold">{faDigits(item.value)}</div>
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        <Button variant="secondary" size="sm" className="w-full justify-start" onClick={exportBackup}>
          <Download className="h-3.5 w-3.5" />
          خروجی کامل پشتیبان
        </Button>
        <label className="inline-flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold hover:bg-[var(--surface-3)]">
          <Upload className="h-3.5 w-3.5" />
          بازیابی از فایل
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setImporting(true);
              const reader = new FileReader();
              reader.onload = () => {
                try {
                  const parsed = JSON.parse(String(reader.result || "{}"));
                  const clean = sanitizeWorkspace(parsed);
                  setData((draft) => ({ ...draft, ...clean, migratedFromLocal: true }));
                  toast.success("پشتیبان بازیابی شد.");
                } catch {
                  toast.error("فایل پشتیبان معتبر نبود.");
                } finally {
                  setImporting(false);
                }
              };
              reader.readAsText(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <FieldHint>{importing ? "در حال خواندن…" : `جمع ساعت ثبت‌شده: ${formatNum(stats.hours)}`}</FieldHint>
      <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] px-2.5 py-2 text-[11px] leading-5">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
        <span>پاک‌کردن داده‌های مرورگر روی داده‌ی سرور اثری ندارد؛ اما پشتیبان بهترین بیمه است.</span>
      </div>
    </section>
  );
}
