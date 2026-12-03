"use client";

import * as React from "react";
import { Upload, FileSpreadsheet, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label, Select } from "@/components/ui/field";
import { parseQuickText, newTask } from "@/lib/engine/parse";
import { cleanTitle, faDigits, normalizePersian, parseNum } from "@/lib/fa";
import type { Task, TaskStatus } from "@/lib/types";

type SheetData = { name: string; rows: (string | number | boolean | null)[][] };

const HEADER_HINTS: Record<string, string> = {
  title: "عنوان",
  status: "وضعیت",
  category: "دسته",
  progress: "پیشرفت",
  hours: "ساعت",
  project: "پروژه",
  owner: "مسئول",
  blocker: "مانع",
  nextStep: "گام",
  date: "تاریخ",
  raw: "متن"
};

const FIELDS = Object.keys(HEADER_HINTS) as (keyof typeof HEADER_HINTS)[];

function guessMapping(headerRow: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  headerRow.forEach((cell, index) => {
    const value = normalizePersian(String(cell || ""));
    if (!value) return;
    FIELDS.forEach((field) => {
      const hint = HEADER_HINTS[field];
      if (mapping[field] != null) return;
      if (value.includes(hint)) mapping[field] = index;
    });
  });
  return mapping;
}

export function ImportDialog({
  open,
  onClose,
  onImport
}: {
  open: boolean;
  onClose: () => void;
  onImport: (tasks: Task[]) => void;
}) {
  const [sheets, setSheets] = React.useState<SheetData[]>([]);
  const [active, setActive] = React.useState(0);
  const [mapping, setMapping] = React.useState<Record<string, number>>({});
  const [busy, setBusy] = React.useState(false);
  const [fileName, setFileName] = React.useState("");
  const [preview, setPreview] = React.useState<Task[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const sheet = sheets[active];
  const headerRow = React.useMemo(() => {
    if (!sheet) return [] as string[];
    const first = sheet.rows[0] || [];
    return first.map((cell) => String(cell ?? ""));
  }, [sheet]);

  React.useEffect(() => {
    if (!sheet) return;
    setMapping(guessMapping(headerRow));
  }, [sheet, headerRow]);

  React.useEffect(() => {
    if (!sheet) {
      setPreview([]);
      return;
    }
    const rows = sheet.rows.slice(1).filter((row) => row.some((cell) => String(cell ?? "").trim()));
    const tasks = rows
      .map((row) => buildTask(row, mapping))
      .filter((task): task is Task => Boolean(task));
    setPreview(tasks);
  }, [sheet, mapping]);

  async function handleFile(file: File) {
    setBusy(true);
    setFileName(file.name);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const parsed: SheetData[] = workbook.SheetNames.map((name) => {
        const worksheet = workbook.Sheets[name];
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: "" }) as (string | number | boolean | null)[][];
        return { name, rows };
      }).filter((entry) => entry.rows.length);
      if (!parsed.length) {
        toast.error("برگی در فایل پیدا نشد.");
        return;
      }
      setSheets(parsed);
      setActive(0);
    } catch {
      toast.error("خواندن فایل انجام نشد؛ فایل سالم و بدون رمز باشد.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setSheets([]);
    setPreview([]);
    setFileName("");
    setMapping({});
    setActive(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent size="lg">
        <DialogHeader title="افزودن از فایل" description="اکسل، CSV یا جدول متنی. سرستون‌ها خودکار تشخیص داده می‌شوند." />

        <div
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--line)] px-4 py-8 text-center transition-colors hover:border-[var(--brand)]/60"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
          </span>
          <p className="mt-2.5 text-[13px] font-bold">فایل را اینجا رها کن</p>
          <p className="mt-1 text-[11.5px] text-[var(--ink-3)]">یا از دکمه‌ی انتخاب فایل استفاده کن — حداکثر ۵ مگابایت</p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.tsv,.txt"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => inputRef.current?.click()}>
            انتخاب فایل
          </Button>
          {fileName ? <p className="mt-2 text-[11.5px] text-[var(--ink-3)]">{fileName}</p> : null}
        </div>

        {sheets.length ? (
          <>
            {sheets.length > 1 ? (
              <div className="mt-4">
                <Label>برگه</Label>
                <Select value={String(active)} onChange={(event) => setActive(Number(event.target.value))}>
                  {sheets.map((entry, index) => (
                    <option key={entry.name} value={index}>
                      {entry.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <div className="mt-4">
              <Label>اتصال ستون‌ها</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {FIELDS.map((field) => (
                  <div key={field} className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[11.5px] text-[var(--ink-3)]">{HEADER_HINTS[field]}</span>
                    <Select
                      value={mapping[field] == null ? "" : String(mapping[field])}
                      onChange={(event) => {
                        const value = event.target.value;
                        setMapping((current) => {
                          const next = { ...current };
                          if (!value) delete next[field];
                          else next[field] = Number(value);
                          return next;
                        });
                      }}
                      className="h-9 text-[12px]"
                    >
                      <option value="">—</option>
                      {headerRow.map((cell, index) => (
                        <option key={index} value={index}>
                          {cell || `ستون ${faDigits(index + 1)}`}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>
              <FieldHint>ستون «عنوان» اجباری است؛ بقیه اختیاری‌اند.</FieldHint>
            </div>

            <div className="mt-4 rounded-xl border border-[var(--line)]">
              <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2 text-[11.5px]">
                <span className="flex items-center gap-1.5 font-bold">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  پیش‌نمایش
                </span>
                <span className="text-[var(--ink-3)]">{faDigits(preview.length)} تسک خوانده شد</span>
              </div>
              <ul className="max-h-52 divide-y divide-[var(--line)] overflow-y-auto text-[12px]">
                {preview.slice(0, 40).map((task, index) => (
                  <li key={`${task.id}-${index}`} className="flex items-center gap-2 px-3 py-1.5">
                    <span className="numeric w-5 shrink-0 text-[10.5px] text-[var(--ink-4)]">{faDigits(index + 1)}</span>
                    <span className="min-w-0 flex-1 truncate">{task.title}</span>
                    <span className="shrink-0 text-[10.5px] text-[var(--ink-4)]">{task.hours ? `${faDigits(task.hours)} س` : ""}</span>
                  </li>
                ))}
                {preview.length === 0 ? (
                  <li className="px-3 py-4 text-center text-[var(--ink-4)]">با این اتصال ستون‌ها، تسکی خوانده نشد.</li>
                ) : null}
              </ul>
            </div>
          </>
        ) : null}

        <DialogFooter>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>
            انصراف
          </Button>
          <Button
            variant="primary"
            disabled={!preview.length}
            onClick={() => {
              onImport(preview);
              reset();
            }}
          >
            <Check className="h-4 w-4" />
            افزودن {preview.length ? faDigits(preview.length) : ""} تسک
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_MAP: { test: RegExp; value: TaskStatus }[] = [
  { test: /(انجام|تکمیل|تمام|کامل|بسته|done|completed)/i, value: "done" },
  { test: /(مسدود|بلاک|blocked|hold)/i, value: "blocked" },
  { test: /(آینده|فردا|planned|todo|برنامه)/i, value: "planned" },
  { test: /(در حال|ادامه|doing|progress)/i, value: "doing" }
];

function buildTask(row: (string | number | boolean | null)[], mapping: Record<string, number>): Task | null {
  const cell = (field: string): string => {
    const index = mapping[field];
    if (index == null) return "";
    return String(row[index] ?? "").trim();
  };

  const title = cleanTitle(cell("title") || cell("raw"));
  if (!title) return null;

  let status: TaskStatus = "doing";
  const statusText = cell("status");
  if (statusText) {
    const found = STATUS_MAP.find((entry) => entry.test.test(statusText));
    if (found) status = found.value;
  }

  const hours = parseNum(cell("hours"));
  const progress = parseNum(cell("progress"));

  return newTask({
    title,
    raw: row.map((value) => String(value ?? "")).join("\t"),
    status,
    category: normalizePersian(cell("category")),
    progress: progress == null ? null : Math.max(0, Math.min(100, progress)),
    hours: hours == null ? null : Math.max(0, hours),
    project: normalizePersian(cell("project")),
    owner: normalizePersian(cell("owner")),
    blocker: normalizePersian(cell("blocker"), { keepPunctuation: true }),
    nextStep: normalizePersian(cell("nextStep"), { keepPunctuation: true }),
    source: "excel"
  });
}
