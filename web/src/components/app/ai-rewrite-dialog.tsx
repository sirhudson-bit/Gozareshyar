"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, Loader2, Check, X, Coffee, Lock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/field";
import { useWorkspace } from "@/components/app/workspace-provider";
import { rewriteTitles, aiInfo, type AiInfo } from "@/app/actions/ai";
import { ruleOn, type EngineCtx } from "@/lib/engine/report";
import { cleanTitle, faDigits, formatNum } from "@/lib/fa";
import { DonateButton, type DonationConfig } from "@/components/donate-button";

type Proposal = { id: string; before: string; after: string; accepted: boolean | null };

export function AiRewriteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData } = useWorkspace();
  const [info, setInfo] = React.useState<AiInfo | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [proposals, setProposals] = React.useState<Proposal[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void aiInfo().then((result) => {
      if (!cancelled) setInfo(result);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const ctx: EngineCtx = { settings: data.settings, tasks: data.tasks, projects: data.projects, rules: data.rules };
  const instructions = data.rules
    .filter((rule) => rule.enabled && rule.type === "linguistic")
    .map((rule) => (typeof rule.config.instruction === "string" ? rule.config.instruction : rule.title))
    .filter(Boolean);
  const candidates = data.tasks.filter((task) => cleanTitle(task.title));

  const donation: DonationConfig | null = info
    ? {
        enabled: info.donationEnabled,
        title: info.donationTitle || "برای من قهوه بخر",
        text: info.donationText,
        url: info.donationUrl,
        cardNumber: info.donationCardNumber,
        cardHolder: info.donationCardHolder,
        quickAmounts: info.quickAmounts
      }
    : null;

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const result = await rewriteTitles({
        tasks: candidates.slice(0, 60).map((task) => ({
          id: task.id,
          title: cleanTitle(task.title),
          status: task.status,
          category: task.category
        })),
        instructions
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setProposals(result.items.map((item) => ({ ...item, accepted: null })));
      toast.success(`${faDigits(result.items.length)} پیشنهاد آماده شد.`);
      const refreshed = await aiInfo();
      if (refreshed) setInfo(refreshed);
    } finally {
      setBusy(false);
    }
  }

  function applyAccepted() {
    const accepted = proposals.filter((proposal) => proposal.accepted !== false);
    if (!accepted.length) {
      toast.message("پیشنهادی برای اعمال انتخاب نشد.");
      return;
    }
    const byId = new Map(accepted.map((proposal) => [proposal.id, proposal.after]));
    setData((draft) => ({
      ...draft,
      tasks: draft.tasks.map((task) => (byId.has(task.id) ? { ...task, title: byId.get(task.id)! } : task))
    }));
    toast.success(`${faDigits(accepted.length)} عنوان به‌روزرسانی شد.`);
    setProposals([]);
    onClose();
  }

  const allowed = info?.allowed;

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent size="lg">
        <DialogHeader
          title="بازنویسی هوشمند عنوان‌ها"
          description="فقط عنوان، وضعیت و دسته‌بندی برای بازنویسی فرستاده می‌شود؛ متن خام و موانع نه. هر پیشنهاد را خودت تأیید می‌کنی."
        />

        {error ? (
          <div className="mb-3 rounded-xl border border-[var(--danger)]/30 bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2.5 text-[12.5px]">
            {error}
          </div>
        ) : null}

        {!info ? (
          <div className="flex items-center justify-center py-10 text-[var(--ink-3)]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : !allowed ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-[var(--accent)]">
              <Lock className="h-5 w-5" />
            </span>
            <h3 className="mt-2.5 text-[14px] font-extrabold">
              {info.reason === "expired" ? "دورهٔ آزمایشی به پایان رسید" : info.reason === "blocked" ? "دسترسی بسته شده است" : "هنوز پیکربندی نشده"}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-6 text-[var(--ink-3)]">
              {info.reason === "expired"
                ? `بازنویسی هوشمند ${faDigits(info.trialDays)} روز آزمایشی بود. برای ادامه، از حمایت مالی استفاده کن یا با مدیر سامانه تماس بگیر.`
                : info.reason === "blocked"
                  ? "دسترسی این حساب به هوش مصنوعی توسط مدیر بسته شده است."
                  : "کلید سرویس هوش مصنوعی هنوز در پنل مدیریت تنظیم نشده است."}
            </p>
            {info.reason === "expired" && donation?.enabled ? (
              <div className="mt-4 flex justify-center">
                <DonateButton donation={donation} />
              </div>
            ) : null}
            <div className="mt-3 text-left">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/help#ai">راهنمای دسترسی</Link>
              </Button>
            </div>
          </div>
        ) : proposals.length ? (
          <div className="max-h-[46vh] space-y-1.5 overflow-y-auto">
            {proposals.map((proposal) => (
              <div key={proposal.id} className="rounded-xl border border-[var(--line)] p-2.5">
                <div className="grid gap-1.5 sm:grid-cols-2">
                  <div className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
                    <div className="text-[10px] text-[var(--ink-4)]">قبل</div>
                    <div className="text-[12.5px] line-through decoration-[var(--ink-4)]/40">{proposal.before}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--brand-soft)] px-2.5 py-1.5">
                    <div className="text-[10px] text-[var(--brand)]">بعد</div>
                    <div className="text-[12.5px] font-semibold">{proposal.after}</div>
                  </div>
                </div>
                <div className="mt-1.5 flex items-center justify-end gap-1.5">
                  <Button
                    variant={proposal.accepted === true ? "primary" : "ghost"}
                    size="sm"
                    onClick={() =>
                      setProposals((current) =>
                        current.map((entry) => (entry.id === proposal.id ? { ...entry, accepted: true } : entry))
                      )
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                    قبول
                  </Button>
                  <Button
                    variant={proposal.accepted === false ? "danger" : "ghost"}
                    size="sm"
                    onClick={() =>
                      setProposals((current) =>
                        current.map((entry) => (entry.id === proposal.id ? { ...entry, accepted: false } : entry))
                      )
                    }
                  >
                    <X className="h-3.5 w-3.5" />
                    رد
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--line)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={info.reason === "trial" ? "brand" : "ok"}>
                {info.reason === "trial" ? `${faDigits(info.daysLeft)} روز از دورهٔ آزمایشی باقی مانده` : "دسترسی رایگان برای مدیر"}
              </Badge>
              <Badge>{faDigits(candidates.length)} تسک قابل بازنویسی</Badge>
              <Badge>{faDigits(instructions.length)} قانون زبانی</Badge>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-6 text-[var(--ink-3)]">
              اگر اتصال برقرار نشود، گزارش فعلی دست‌نخورده می‌ماند. تا {faDigits(Math.min(candidates.length, 60))} تسک در یک درخواست فرستاده می‌شود.
            </p>
            {info.reason === "trial" && info.trialEndsAt ? (
              <p className="mt-1 text-[11.5px] text-[var(--ink-4)]">
                پایان دسترسی: <span className="font-semibold">{new Date(info.trialEndsAt).toLocaleDateString("fa-IR")}</span>
              </p>
            ) : null}
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            بستن
          </Button>
          {allowed ? (
            proposals.length ? (
              <Button variant="primary" onClick={applyAccepted}>
                <Check className="h-4 w-4" />
                اعمال پیشنهادهای قبول‌شده
              </Button>
            ) : (
              <Button variant="primary" onClick={run} disabled={busy || !candidates.length}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                شروع بازنویسی
              </Button>
            )
          ) : donation?.enabled && info?.reason === "expired" ? (
            <div className="flex items-center gap-2">
              <Coffee className="h-4 w-4 text-[var(--accent)]" />
              <span className="text-[12px] text-[var(--ink-3)]">حمایت هزینه‌ی هوش مصنوعی را نگه می‌دارد</span>
            </div>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
