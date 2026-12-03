"use client";

import * as React from "react";
import { Coffee, Copy, Check, HeartHandshake } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { faDigits } from "@/lib/fa";

export type DonationConfig = {
  enabled: boolean;
  title: string;
  text: string;
  url: string;
  cardNumber: string;
  cardHolder: string;
  quickAmounts: number[];
};

export function DonateButton({
  donation,
  compact = false,
  className = ""
}: {
  donation: DonationConfig;
  compact?: boolean;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [amount, setAmount] = React.useState<number | null>(donation.quickAmounts[0] ?? null);
  const [custom, setCustom] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  if (!donation.enabled) return null;

  const value = custom ? Number(custom.replace(/[^\d]/g, "")) : amount;

  async function copyCard() {
    if (!donation.cardNumber) return;
    try {
      await navigator.clipboard.writeText(donation.cardNumber.replace(/\s/g, ""));
      setCopied(true);
      toast.success("شماره‌ی کارت کپی شد.");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("کپی نشد؛ شماره را دستی بردار.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--surface-2)] ${className}`
            : `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--accent)]/40 bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-4 py-2.5 text-[13.5px] font-bold text-[var(--accent)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] ${className}`
        }
        aria-label={donation.title}
      >
        <Coffee className={compact ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0"} />
        <span className={compact ? "hidden sm:inline" : ""}>{donation.title}</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader title={donation.title} description={donation.text} />

          {donation.quickAmounts.length ? (
            <div className="mb-4">
              <div className="mb-2 text-[12.5px] font-semibold text-[var(--ink-2)]">مبلغ حمایت (تومان)</div>
              <div className="flex flex-wrap gap-2">
                {donation.quickAmounts.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setAmount(option);
                      setCustom("");
                    }}
                    className={`numeric rounded-lg border px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                      !custom && amount === option
                        ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-[var(--accent)]"
                        : "border-[var(--line)] text-[var(--ink-2)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    {faDigits(option.toLocaleString("en-US"))}
                  </button>
                ))}
                <input
                  value={custom}
                  onChange={(event) => setCustom(event.target.value.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="مبلغ دلخواه"
                  className="numeric w-32 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[12.5px] focus:border-[var(--brand)] focus:outline-none"
                  aria-label="مبلغ دلخواه"
                />
              </div>
            </div>
          ) : null}

          {donation.cardNumber ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[12px] text-[var(--ink-3)]">شماره‌ی کارت</span>
                {donation.cardHolder ? <span className="text-[12px] font-semibold">{donation.cardHolder}</span> : null}
              </div>
              <div className="flex items-center gap-2">
                <code className="ltr flex-1 select-all rounded-lg bg-[var(--surface)] px-3 py-2 text-[15px] font-bold tracking-[0.09em]">
                  {donation.cardNumber.replace(/(\d{4})(?=\d)/g, "$1 ")}
                </code>
                <Button type="button" variant="secondary" size="icon" onClick={copyCard} aria-label="کپی شماره کارت">
                  {copied ? <Check className="h-4 w-4 text-[var(--ok)]" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              {value ? (
                <p className="numeric mt-2 text-[12px] text-[var(--ink-3)]">مبلغ انتخابی: {faDigits(Number(value).toLocaleString("en-US"))} تومان</p>
              ) : null}
            </div>
          ) : null}

          {donation.url ? (
            <Button asChild variant="primary" className="mt-3 w-full">
              <a href={donation.url} target="_blank" rel="noopener noreferrer">
                <HeartHandshake className="h-4 w-4" />
                حمایت آنلاین
              </a>
            </Button>
          ) : null}

          {!donation.cardNumber && !donation.url ? (
            <p className="rounded-lg bg-[var(--surface-2)] px-3 py-2.5 text-[12.5px] text-[var(--ink-3)]">
              راه‌های حمایت هنوز تنظیم نشده است. کمی بعد دوباره سر بزن.
            </p>
          ) : null}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              بستن
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
