"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

/* ─────────────────────────────  کارت و بخش  ───────────────────────────── */

export function Card({
  children,
  className,
  padded = true
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={cn("card", padded && "p-4 sm:p-5", className)}>{children}</section>
  );
}

export function SectionHeader({
  title,
  description,
  icon: Icon,
  action
}: {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon ? (
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[14px] font-extrabold leading-6">{title}</h2>
          {description ? <p className="mt-0.5 text-[12px] leading-6 text-[var(--ink-3)]">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ─────────────────────────────  وضعیت  ───────────────────────────── */

export function StatusPill({
  ok,
  okLabel = "سالم",
  failLabel = "خطا",
  pending
}: {
  ok: boolean | null;
  okLabel?: string;
  failLabel?: string;
  pending?: boolean;
}) {
  if (pending) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--ink-4)]" />
        در حال بررسی
      </span>
    );
  }
  if (ok === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--warn)_16%,transparent)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--warn)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--warn)]" />
        نامشخص
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
        ok
          ? "bg-[color-mix(in_srgb,var(--ok)_16%,transparent)] text-[var(--ok)]"
          : "bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-[var(--danger)]"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-[var(--ok)]" : "bg-[var(--danger)]")} />
      {ok ? okLabel : failLabel}
    </span>
  );
}

/* ─────────────────────────────  سوییچ ردیفی  ───────────────────────────── */

export function ToggleRow({
  checked,
  onChange,
  title,
  description,
  disabled
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-3">
      <div className="min-w-0">
        <div className="text-[12.5px] font-bold">{title}</div>
        {description ? <p className="mt-0.5 text-[11.5px] leading-5 text-[var(--ink-3)]">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50",
          checked ? "border-[var(--brand)] bg-[var(--brand)]" : "border-[var(--line)] bg-[var(--surface-3)]"
        )}
      >
        <span
          className={cn(
            "block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform",
            checked ? "-translate-x-1" : "-translate-x-6"
          )}
        />
      </button>
    </div>
  );
}

/* ─────────────────────────────  انتخاب قطعه‌ای  ───────────────────────────── */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; hint?: string }[];
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-xl border px-3 py-2.5 text-right transition-colors",
            value === option.value
              ? "border-[var(--brand)] bg-[var(--brand-soft)]"
              : "border-[var(--line)] hover:bg-[var(--surface-2)]"
          )}
        >
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "grid h-4 w-4 shrink-0 place-items-center rounded-full border-2",
                value === option.value ? "border-[var(--brand)]" : "border-[var(--line)]"
              )}
            >
              {value === option.value ? <span className="h-2 w-2 rounded-full bg-[var(--brand)]" /> : null}
            </span>
            <span className="text-[12.5px] font-bold">{option.label}</span>
          </span>
          {option.hint ? <span className="mt-1 block pr-6 text-[11px] leading-5 text-[var(--ink-3)]">{option.hint}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────────  آکاردئون  ───────────────────────────── */

export function Accordion({
  title,
  description,
  defaultOpen = false,
  children,
  badge
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-right"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-[12.5px] font-bold">
            {title}
            {badge}
          </span>
          {description ? <span className="mt-0.5 block text-[11.5px] leading-5 text-[var(--ink-3)]">{description}</span> : null}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-[var(--ink-3)] transition-transform", open && "rotate-180")} />
      </button>
      {open ? <div className="border-t border-[var(--line)] p-3.5">{children}</div> : null}
    </div>
  );
}

/* ─────────────────────────────  نتایج تست  ───────────────────────────── */

export type ProbeStep = { key: string; label: string; ok: boolean | null; detail: string };

export function ProbeList({ steps }: { steps: ProbeStep[] }) {
  return (
    <ul className="mt-3 space-y-1.5">
      {steps.map((step) => (
        <li key={step.key} className="flex flex-wrap items-start gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[11.5px]">
          <span className="w-[104px] shrink-0 font-semibold">{step.label}</span>
          <StatusPill ok={step.ok} okLabel="سالم" failLabel="مشکل" />
          <span className="min-w-0 flex-1 break-words text-[var(--ink-3)]" dir="auto">
            {step.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ─────────────────────────────  انتخاب مدل قابل جست‌وجو  ───────────────────────────── */

export function ModelPicker({
  value,
  onChange,
  models,
  freeInput = true,
  name = "aiModel"
}: {
  value: string;
  onChange: (value: string) => void;
  models: { id: string; label: string; vendor: string; note: string }[];
  freeInput?: boolean;
  name?: string;
}) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [custom, setCustom] = React.useState("");

  const filtered = models.filter((model) => {
    const haystack = `${model.id} ${model.label} ${model.vendor}`.toLowerCase();
    return !query || haystack.includes(query.toLowerCase());
  });

  const vendors = Array.from(new Set(filtered.map((model) => model.vendor)));

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        onClick={() => setOpen((state) => !state)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-right"
      >
        <span className="min-w-0">
          <span className="ltr block truncate text-[12.5px] font-bold" dir="ltr">
            {value || "انتخاب مدل"}
          </span>
          <span className="mt-0.5 block text-[11px] text-[var(--ink-3)]">
            {models.find((model) => model.id === value)?.note || "از فهرست انتخاب کن یا شناسه را دستی بنویس"}
          </span>
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-[var(--ink-3)] transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="mt-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-2">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جست‌وجوی مدل…"
            className="mb-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[12px] focus:border-[var(--brand)] focus:outline-none"
          />
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {vendors.map((vendor) => (
              <div key={vendor}>
                <div className="px-1.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--ink-4)]">{vendor}</div>
                {filtered
                  .filter((model) => model.vendor === vendor)
                  .map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => {
                        onChange(model.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-right transition-colors hover:bg-[var(--surface-2)]",
                        value === model.id && "bg-[var(--brand-soft)]"
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold">{model.label}</span>
                        <span className="ltr block truncate text-[10.5px] text-[var(--ink-4)]" dir="ltr">
                          {model.id}
                        </span>
                      </span>
                      {value === model.id ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--brand)]" /> : null}
                    </button>
                  ))}
              </div>
            ))}
            {!filtered.length ? <p className="px-2 py-3 text-center text-[11.5px] text-[var(--ink-4)]">مدلی پیدا نشد.</p> : null}
          </div>

          {freeInput ? (
            <div className="mt-2 flex items-center gap-1.5 border-t border-[var(--line)] pt-2">
              <input
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="شناسهٔ مدل دلخواه"
                dir="ltr"
                className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5 text-left text-[11.5px] focus:border-[var(--brand)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!custom.trim()}
                onClick={() => {
                  onChange(custom.trim());
                  setCustom("");
                  setOpen(false);
                }}
                className="rounded-lg bg-[var(--brand)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--brand-ink)] disabled:opacity-40"
              >
                استفاده
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
