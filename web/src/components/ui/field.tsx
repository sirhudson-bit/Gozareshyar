"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

export const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn("text-[13px] font-semibold text-[var(--ink-2)] mb-1.5 block", className)}
    {...props}
  />
));
Label.displayName = "Label";

const fieldBase =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-4)] transition-colors focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_14%,transparent)] disabled:opacity-60";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input ref={ref} type={type} className={cn(fieldBase, "h-11", className)} {...props} />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldBase, "min-h-24 py-3 leading-7 resize-y", className)} {...props} />
  )
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(fieldBase, "h-11 appearance-none pl-9 cursor-pointer", className)}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-4)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
);
Select.displayName = "Select";

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-[12.5px] font-medium text-[var(--danger)]">{children}</p>;
}

export function FieldHint({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-[12px] text-[var(--ink-3)] leading-6">{children}</p>;
}

/** ورودی رمز با دکمه‌ی نمایش/پنهان — همه‌ی فرم‌ها از همین استفاده می‌کنند */
export const PasswordInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          dir="ltr"
          className={cn(fieldBase, "h-11 pl-11 text-left", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "پنهان‌کردن رمز" : "نمایش رمز"}
          aria-pressed={visible}
          className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--ink-3)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
        >
          {visible ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 3l18 18" />
              <path d="M10.6 5.8A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.3 3.1M6.4 6.7A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a10 10 0 0 0 4.2-.9" />
              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export function Switch({
  checked,
  onCheckedChange,
  id,
  label
}: {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  id?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
        checked ? "border-[var(--brand)] bg-[var(--brand)]" : "border-[var(--line)] bg-[var(--surface-3)]"
      )}
    >
      <span
        className={cn(
          "block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform",
          "h-[18px] w-[18px]",
          checked ? "-translate-x-1" : "-translate-x-6"
        )}
      />
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "ok" | "warn" | "danger";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-[var(--surface-3)] text-[var(--ink-2)]",
    brand: "bg-[var(--brand-soft)] text-[var(--brand)]",
    ok: "bg-[color-mix(in_srgb,var(--ok)_16%,transparent)] text-[var(--ok)]",
    warn: "bg-[color-mix(in_srgb,var(--warn)_18%,transparent)] text-[var(--warn)]",
    danger: "bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-[var(--danger)]"
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold leading-6",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
