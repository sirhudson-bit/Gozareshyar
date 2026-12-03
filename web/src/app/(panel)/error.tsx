"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw, Home, AlertTriangle } from "lucide-react";

/** مرز خطای پنل: هر خطای رندر، پیام فارسی + راه بازیابی نشان می‌دهد، نه صفحهٔ سفید. */
export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    // فقط شناسه برای پیگیری؛ متن خطا ممکن است داده‌ی کاربر داشته باشد
    console.error("panel error", error.digest || "no-digest");
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-[var(--danger)]">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-lg font-extrabold">این صفحه باز نشد</h1>
      <p className="mt-1.5 text-[12.5px] leading-6 text-[var(--ink-3)]">
        خطایی موقت رخ داد و داده‌های تو دست‌نخورده است. یک‌بار دیگر امتحان کن؛ اگر تکرار شد به پشتیبانی بگو.
      </p>
      {error.digest ? (
        <p className="mt-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1 text-[10.5px] text-[var(--ink-4)]">
          شناسهٔ خطا: <span className="ltr">{error.digest}</span>
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-[12.5px] font-bold text-[var(--brand-ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          تلاش دوباره
        </button>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-4 py-2 text-[12.5px] font-bold"
        >
          <Home className="h-3.5 w-3.5" />
          داشبورد
        </Link>
      </div>
    </div>
  );
}
