"use client";

import * as React from "react";
import { Copy, Download, Printer, Share2, Mail, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Select } from "@/components/ui/field";
import { useWorkspace } from "@/components/app/workspace-provider";
import { buildReport, reportToCsv, type EngineCtx } from "@/lib/engine/report";
import { faDigits, jalaliISO, todayJalali } from "@/lib/fa";
import { uid } from "@/lib/workspace";
import type { ReportItem, ReportSection, Settings } from "@/lib/types";

export function PreviewPanel() {
  const { data, setData } = useWorkspace();
  const [busy, setBusy] = React.useState(false);

  const ctx: EngineCtx = { settings: data.settings, tasks: data.tasks, projects: data.projects, rules: data.rules };
  const report = React.useMemo(() => buildReport(ctx), [data.settings, data.tasks, data.projects, data.rules]);

  function saveToHistory() {
    setData((draft) => ({
      ...draft,
      history: [
        {
          id: uid("h"),
          key: `${report.template}-${jalaliISO(todayJalali())}`,
          savedAt: new Date().toISOString(),
          dateLabel: report.dateLabel,
          title: report.title,
          template: report.template,
          author: draft.settings.author,
          role: draft.settings.role,
          team: draft.settings.team,
          project: draft.settings.defaultProject,
          text: report.text,
          markdown: report.markdown,
          counts: report.counts,
          tasks: draft.tasks
        },
        ...draft.history
      ].slice(0, 100)
    }));
    toast.success("گزارش در تاریخچه ذخیره شد.");
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} کپی شد.`);
    } catch {
      toast.error("کپی نشد؛ متن را دستی انتخاب کن.");
    }
  }

  function download(filename: string, content: string, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  async function shareReport() {
    const text = report.text;
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share({ title: report.title, text });
        return;
      } catch {
        // کاربر انصراف داد یا اشتراک در دسترس نبود
      }
    }
    await copy(text, "متن گزارش");
  }

  function openMessenger(kind: "telegram" | "whatsapp") {
    const text = encodeURIComponent(report.text);
    const url = kind === "telegram" ? `https://t.me/share/url?url=&text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function emailReport() {
    const subject = encodeURIComponent(report.title);
    const body = encodeURIComponent(report.text);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  function updateTemplate(template: Settings["template"]) {
    setData((draft) => ({ ...draft, settings: { ...draft.settings, template } }));
  }

  const fileBase = `gozareshyar-${jalaliISO(todayJalali())}`;

  if (!data.tasks.filter((task) => task.title.trim()).length) {
    return (
      <div className="card flex flex-col items-center justify-center px-5 py-20 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--ink-3)]">
          <FileText className="h-6 w-6" />
        </span>
        <h3 className="mt-3.5 text-[15px] font-extrabold">برای دیدن گزارش، اول چند تسک اضافه کن.</h3>
        <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-[var(--ink-3)]">
          وقتی تسک‌ها آماده باشند، گزارش همین‌جا ساخته می‌شود و می‌توانی کپی یا دانلودش کنی.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-3">
        <section className="card p-4">
          <h2 className="mb-2.5 text-[13px] font-extrabold">تنظیمات سریع</h2>
          <label className="mb-1 block text-[11.5px] text-[var(--ink-3)]" htmlFor="template">
            قالب گزارش
          </label>
          <Select
            id="template"
            value={data.settings.template}
            onChange={(event) => updateTemplate(event.target.value as Settings["template"])}
          >
            <option value="daily">گزارش روزانه‌ی کامل</option>
            <option value="brief">خلاصه‌ی مدیریتی</option>
            <option value="admin">گزارش کار اداری</option>
          </Select>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { label: "تسک‌ها", value: report.counts.tasks },
              { label: "انجام‌شده", value: report.counts.done },
              { label: "موانع", value: report.counts.blocked },
              { label: "ساعت", value: report.counts.totalHours }
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-[var(--surface-2)] px-2 py-1.5 text-center">
                <div className="text-[10px] text-[var(--ink-4)]">{item.label}</div>
                <div className="numeric text-[13px] font-extrabold">{faDigits(item.value)}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-2 text-[13px] font-extrabold">خروجی</h2>
          <div className="space-y-1.5">
            <Button variant="secondary" size="sm" className="w-full justify-start" onClick={() => copy(report.text, "متن")}>
              <Copy className="h-3.5 w-3.5" />
              کپی متن ساده
            </Button>
            <Button variant="secondary" size="sm" className="w-full justify-start" onClick={() => copy(report.markdown, "مارک‌داون")}>
              <Copy className="h-3.5 w-3.5" />
              کپی مارک‌داون
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => download(`${fileBase}.txt`, report.text)}
            >
              <Download className="h-3.5 w-3.5" />
              دانلود متن
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => download(`${fileBase}.md`, report.markdown, "text/markdown;charset=utf-8")}
            >
              <Download className="h-3.5 w-3.5" />
              دانلود مارک‌داون
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => download(`${fileBase}.csv`, reportToCsv(report), "text/csv;charset=utf-8")}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              خروجی CSV (اکسل)
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={shareReport}>
              <Share2 className="h-3.5 w-3.5" />
              اشتراک سیستمی
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => openMessenger("telegram")}>
              <Share2 className="h-3.5 w-3.5" />
              تلگرام
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => openMessenger("whatsapp")}>
              <Share2 className="h-3.5 w-3.5" />
              واتس‌اپ
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={emailReport}>
              <Mail className="h-3.5 w-3.5" />
              ارسال با رایانامه
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              چاپ گزارش
            </Button>
          </div>
          <div className="my-3 h-px bg-[var(--line)]" />
          <Button variant="soft" size="sm" className="w-full" onClick={saveToHistory} disabled={busy}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            ذخیره در تاریخچه
          </Button>
        </section>
      </aside>

      <section className="min-w-0">
        <div className="card overflow-hidden">
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-extrabold">پیش‌نمایش</h2>
              <Badge tone="brand">
                {report.template === "brief" ? "خلاصه‌ی مدیریتی" : report.template === "admin" ? "گزارش کار اداری" : "گزارش روزانه"}
              </Badge>
            </div>
            {report.warnings.length ? (
              <Badge tone="warn">{faDigits(report.warnings.length)} هشدار نگارشی</Badge>
            ) : (
              <Badge tone="ok">بدون هشدار</Badge>
            )}
          </div>

          <div className="paper m-3 p-5 sm:m-4">
            <h1 className="text-[17px] font-extrabold">{report.title}</h1>
            {report.metaText ? <p className="muted mt-1 text-[11.5px]">{report.metaText}</p> : null}
            {report.intro ? <p className="mt-3 text-[12.5px] leading-7">{report.intro}</p> : null}

            {report.sections.map((section) => (
              <section key={section.key} className="mt-4">
                <h2 className="text-[13.5px] font-extrabold">
                  <span aria-hidden="true">{section.emoji}</span> {section.title}
                </h2>
                {section.paragraphs ? (
                  section.paragraphs.length ? (
                    section.paragraphs.map((paragraph, index) => (
                      <p key={index} className="mt-1.5 text-[12.5px] leading-7">
                        {paragraph}
                      </p>
                    ))
                  ) : (
                    <p className="muted mt-1 text-[12px]">موردی ثبت نشده است.</p>
                  )
                ) : (
                  <ReportSectionBody section={section} />
                )}
              </section>
            ))}
          </div>
        </div>

        {report.warnings.length ? (
          <div className="card no-print mt-3 p-3.5">
            <h3 className="text-[12.5px] font-extrabold text-[var(--warn)]">هشدارهای نگارشی</h3>
            <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--ink-2)]">
              {report.warnings.slice(0, 8).map((warning) => {
                const task = data.tasks.find((item) => item.id === warning.taskId);
                return (
                  <li key={warning.taskId} className="flex flex-wrap gap-1.5">
                    <span className="font-semibold">{task?.title || "تسک"}:</span>
                    <span>{warning.messages.join(" ")}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function ReportRow({ item, index }: { item: ReportItem; index: number }) {
  return (
    <li className="flex gap-2">
      <span className="numeric shrink-0 text-[11px] opacity-60">{faDigits(index + 1)}.</span>
      <span>
        {item.title}
        {item.details.length ? <span className="muted"> — {item.details.join(" — ")}</span> : null}
        {item.blocker ? <span className="muted"> — مانع: {item.blocker}</span> : null}
        {item.solution ? <span className="muted"> — راهکار: {item.solution}</span> : null}
      </span>
    </li>
  );
}

/** بدنه‌ی یک بخش گزارش: گروه‌بندی اداری، فهرست ساده یا پیام خالی. */
function ReportSectionBody({ section }: { section: ReportSection }) {
  const hasGroups = Boolean(section.groups?.length);
  const hasItems = Boolean(section.items?.length);
  if (!hasGroups && !hasItems) {
    return <p className="muted mt-1 text-[12px]">موردی ثبت نشده است.</p>;
  }
  return (
    <>
      {section.groups?.map((group) => (
        <div key={group.key} className="mt-2">
          <h3 className="muted text-[11.5px] font-bold">— {group.title}</h3>
          <ol className="mt-1 space-y-1 text-[12.5px] leading-7">
            {group.items.map((item, index) => (
              <ReportRow key={`${item.taskId}-${index}`} item={item} index={index} />
            ))}
          </ol>
        </div>
      ))}
      {hasItems ? (
        <ol className="mt-1.5 space-y-1 text-[12.5px] leading-7">
          {section.items!.map((item, index) => (
            <ReportRow key={`${item.taskId}-${index}`} item={item} index={index} />
          ))}
        </ol>
      ) : null}
    </>
  );
}
