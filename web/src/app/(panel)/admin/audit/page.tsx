import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { faDigits, datetimeFa } from "@/lib/fa";
import { Badge } from "@/components/ui/field";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "رویدادها" };

const LABELS: Record<string, string> = {
  "settings.sms.save": "ذخیره‌ی تنظیمات پیامک",
  "settings.ai.save": "ذخیره‌ی تنظیمات هوش مصنوعی",
  "settings.donation.save": "ذخیره‌ی تنظیمات حمایت",
  "settings.general.save": "ذخیره‌ی تنظیمات عمومی",
  "sms.test": "ارسال پیام آزمایشی",
  "sms.diagnostics": "تست اتصال پیامک",
  "sms.broadcast": "ارسال پیام همگانی",
  "user.activate": "فعال‌سازی حساب",
  "user.suspend": "تعلیق حساب",
  "user.role": "تغییر نقش",
  "user.create": "ساخت کاربر",
  "user.delete": "حذف کاربر",
  "user.ai.grant": "افزودن دسترسی هوش مصنوعی",
  "user.ai.block": "بستن دسترسی هوش مصنوعی",
  "user.password.reset": "تغییر رمز کاربر",
  "otp.clear": "پاک‌کردن کدهای ورود"
};

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ page?: string; action?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1) || 1);
  const perPage = 40;
  const where: Prisma.AuditLogWhereInput = params.action ? { action: params.action } : {};

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: { actor: { select: { phone: true, name: true } } }
    })
  ]);

  const pages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div>
      <div className="card mb-3 flex flex-wrap items-center gap-2 p-2.5 text-[12px]">
        <span className="font-bold">رویدادهای مدیریتی</span>
        <Badge>{faDigits(total)}</Badge>
        <div className="flex-1" />
        <span className="text-[11px] text-[var(--ink-4)]">صفحه {faDigits(page)} از {faDigits(pages)}</span>
      </div>

      <ul className="space-y-1">
        {logs.length === 0 ? (
          <li className="card px-4 py-10 text-center text-[12px] text-[var(--ink-4)]">رویدادی ثبت نشده است.</li>
        ) : (
          logs.map((log) => (
            <li key={log.id} className="card flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{LABELS[log.action] || log.action}</Badge>
                <span className="ltr numeric text-[11px] text-[var(--ink-3)]">{log.actor ? faDigits(log.actor.phone) : "سامانه"}</span>
                {log.meta ? (
                  <code className="ltr max-w-[380px] truncate rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--ink-3)]">
                    {JSON.stringify(log.meta)}
                  </code>
                ) : null}
              </div>
              <span className="text-[10.5px] text-[var(--ink-4)]">{datetimeFa(log.createdAt)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
