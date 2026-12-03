"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Send, Loader2, Trash2, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { broadcastSms, clearOtpCodes } from "@/app/actions/admin";
import { faDigits, datetimeFa } from "@/lib/fa";

export function SmsClient({
  logs,
  total,
  page,
  perPage,
  status,
  kind,
  activeOtps,
  broadcastEnabled,
  smsEnabled
}: {
  logs: { id: string; phone: string; text: string; kind: string; status: string; transport: string; providerId: string; error: string; createdAt: string }[];
  total: number;
  page: number;
  perPage: number;
  status: string;
  kind: string;
  activeOtps: number;
  broadcastEnabled: boolean;
  smsEnabled: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = React.useState<string | null>(null);
  const pages = Math.max(1, Math.ceil(total / perPage));

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`/admin/sms?${next.toString()}`);
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-3.5">
          <div className="text-[11px] text-[var(--ink-3)]">کل ارسال‌ها</div>
          <div className="numeric mt-0.5 text-lg font-extrabold">{faDigits(total)}</div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-[var(--ink-3)]">کد فعال در انتظار</div>
          <div className="numeric mt-0.5 text-lg font-extrabold">{faDigits(activeOtps)}</div>
        </div>
        <div className="card flex items-center justify-between p-3.5">
          <div>
            <div className="text-[11px] text-[var(--ink-3)]">وضعیت سرویس</div>
            <Badge tone={smsEnabled ? "ok" : "warn"}>{smsEnabled ? "فعال" : "خاموش"}</Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy === "clear"}
            onClick={async () => {
              setBusy("clear");
              try {
                const result = await clearOtpCodes();
                toast[result.ok ? "success" : "error"](result.message || "");
                router.refresh();
              } finally {
                setBusy(null);
              }
            }}
          >
            {busy === "clear" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            پاک‌کردن کدها
          </Button>
        </div>
      </div>

      {broadcastEnabled ? (
        <form
          className="card space-y-2.5 p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            if (!confirm("پیام برای همه‌ی کاربران انتخاب‌شده ارسال شود؟ این کار هزینه‌ی پیامک دارد.")) return;
            setBusy("broadcast");
            try {
              const result = await broadcastSms(formData);
              toast[result.ok ? "success" : "error"](result.message || "");
              if (result.ok) {
                (event.target as HTMLFormElement).reset();
                router.refresh();
              }
            } finally {
              setBusy(null);
            }
          }}
        >
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[var(--brand)]" />
            <h2 className="text-[13.5px] font-extrabold">پیام همگانی</h2>
          </div>
          <div>
            <Label htmlFor="broadcast-text">متن پیام</Label>
            <Textarea id="broadcast-text" name="text" maxLength={400} placeholder="متن پیام برای کاربران…" />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[160px]">
              <Label htmlFor="audience">مخاطبان</Label>
              <Select id="audience" name="audience" defaultValue="all">
                <option value="all">همه‌ی کاربران فعال</option>
                <option value="trial">کاربران با دسترسی هوش مصنوعی</option>
              </Select>
            </div>
            <FieldHint>حداکثر ۲۰۰ گیرنده در هر ارسال.</FieldHint>
            <div className="flex-1" />
            <Button type="submit" variant="primary" size="sm" disabled={busy === "broadcast"}>
              {busy === "broadcast" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              ارسال
            </Button>
          </div>
        </form>
      ) : null}

      <div className="card p-2.5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Select value={status} onChange={(event) => updateParam("status", event.target.value)} className="h-8 w-auto text-[11.5px]" aria-label="وضعیت">
            <option value="">همه‌ی وضعیت‌ها</option>
            <option value="sent">ارسال شد</option>
            <option value="failed">ناموفق</option>
            <option value="dev">حالت توسعه</option>
            <option value="skipped">رد شد</option>
          </Select>
          <Select value={kind} onChange={(event) => updateParam("kind", event.target.value)} className="h-8 w-auto text-[11.5px]" aria-label="نوع">
            <option value="">همه‌ی انواع</option>
            <option value="otp">کد ورود</option>
            <option value="test">آزمایشی</option>
            <option value="broadcast">همگانی</option>
            <option value="system">سیستمی</option>
          </Select>
          <div className="flex-1" />
          <Badge>{faDigits(total)} ردیف</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-[11.5px]">
            <thead className="bg-[var(--surface-2)] text-[10.5px] text-[var(--ink-3)]">
              <tr>
                <th className="px-2.5 py-1.5 font-semibold">شماره</th>
                <th className="px-2.5 py-1.5 font-semibold">نوع</th>
                <th className="px-2.5 py-1.5 font-semibold">وضعیت</th>
                <th className="hidden px-2.5 py-1.5 font-semibold md:table-cell">متن (کد حذف شده)</th>
                <th className="px-2.5 py-1.5 font-semibold">زمان</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-2.5 py-8 text-center text-[var(--ink-4)]">ارسالی ثبت نشده است.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-t border-[var(--line)]">
                    <td className="ltr numeric whitespace-nowrap px-2.5 py-1.5 font-semibold">{faDigits(log.phone)}</td>
                    <td className="px-2.5 py-1.5">{log.kind}</td>
                    <td className="px-2.5 py-1.5">
                      <Badge tone={log.status === "sent" || log.status === "dev" ? "ok" : log.status === "failed" ? "danger" : "warn"}>{log.status}</Badge>
                      {log.error ? <div className="mt-0.5 text-[10px] text-[var(--danger)]">{log.error}</div> : null}
                    </td>
                    <td className="hidden max-w-[260px] truncate px-2.5 py-1.5 text-[var(--ink-3)] md:table-cell">{log.text}</td>
                    <td className="whitespace-nowrap px-2.5 py-1.5 text-[10.5px] text-[var(--ink-4)]">{datetimeFa(log.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 ? (
          <div className="mt-2 flex items-center justify-center gap-2">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))}>قبلی</Button>
            <span className="numeric text-[11.5px] text-[var(--ink-3)]">{faDigits(page)} از {faDigits(pages)}</span>
            <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => updateParam("page", String(page + 1))}>بعدی</Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
