import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { faDigits, datetimeFa } from "@/lib/fa";
import { Badge } from "@/components/ui/field";
import { Users, MessageSquare, Sparkles, Coffee, Activity } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "پنل مدیریت" };

export default async function AdminOverview() {
  const admin = await requireAdmin();
  const settings = await getSettings();

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, activeUsers, newUsers, workspaces, smsWeek, aiTrials, donations, recentLogs] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.workspace.count(),
    prisma.smsLog.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { aiAccessUntil: { gt: new Date() } } }),
    prisma.donation.aggregate({ _sum: { amount: true }, _count: true }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: { select: { phone: true } } } })
  ]);

  const cards = [
    { label: "کاربران", value: users, hint: `${faDigits(activeUsers)} فعال · ${faDigits(newUsers)} تازه در ۷ روز`, icon: Users, href: "/admin/users" },
    { label: "فضای کاری", value: workspaces, hint: "کاربرانی که داده دارند", icon: Activity, href: "/admin/users" },
    { label: "پیامک ۷ روز", value: smsWeek, hint: settings.smsEnabled ? "سرویس فعال" : "سرویس خاموش", icon: MessageSquare, href: "/admin/sms" },
    { label: "دسترسی هوش مصنوعی", value: aiTrials, hint: `دورهٔ ${faDigits(settings.aiTrialDays)} روزه`, icon: Sparkles, href: "/admin/users" }
  ];

  return (
    <div className="space-y-4">
      <div>
        <p className="kicker">مدیریت</p>
        <h2 className="display-2 mt-0.5">نمای کلی سامانه</h2>
        <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
          خوش آمدی، {admin.name || admin.phone}. وضعیت سرویس و کاربران از همین‌جا مدیریت می‌شود.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="card p-4 transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between">
              <span className="text-[11.5px] text-[var(--ink-3)]">{card.label}</span>
              <card.icon className="h-4 w-4 text-[var(--ink-4)]" />
            </div>
            <div className="numeric mt-1.5 text-2xl font-extrabold">{faDigits(card.value)}</div>
            <div className="mt-0.5 text-[11px] text-[var(--ink-4)]">{card.hint}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-2.5 text-[13.5px] font-extrabold">وضعیت سرویس‌ها</h2>
          <ul className="space-y-1.5 text-[12.5px]">
            <li className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
              <span>پنل پیامک (ملی‌پیامک)</span>
              <Badge tone={settings.smsEnabled ? "ok" : "warn"}>{settings.smsEnabled ? "فعال" : "خاموش"}</Badge>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
              <span>هوش مصنوعی</span>
              <Badge tone={settings.aiEnabled ? "ok" : "warn"}>{settings.aiEnabled ? "فعال" : "خاموش"}</Badge>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
              <span>حمایت مالی</span>
              <Badge tone={settings.donationEnabled ? "ok" : "neutral"}>{settings.donationEnabled ? "نمایش داده می‌شود" : "پنهان"}</Badge>
            </li>
            <li className="flex items-center justify-between rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
              <span>اعتبار کد ورود</span>
              <span className="numeric">{faDigits(settings.otpTtlSeconds)} ثانیه</span>
            </li>
          </ul>
          <div className="mt-2.5 flex gap-2">
            <Link href="/admin/settings" className="rounded-lg bg-[var(--brand-soft)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--brand)]">
              تنظیمات سرویس
            </Link>
            <Link href="/admin/sms" className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink-2)]">
              لاگ پیامک
            </Link>
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-[13.5px] font-extrabold">حمایت‌های مالی</h2>
            <Coffee className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="rounded-xl bg-[var(--surface-2)] p-3">
            <div className="text-[11px] text-[var(--ink-3)]">جمع ثبت‌شده</div>
            <div className="numeric mt-0.5 text-xl font-extrabold">
              {faDigits((donations._sum.amount || 0).toLocaleString("en-US"))} <span className="text-[12px] font-normal text-[var(--ink-3)]">تومان</span>
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--ink-4)]">{faDigits(donations._count)} قصد حمایت ثبت شده</div>
          </div>
          <Link href="/admin/donations" className="mt-2.5 inline-block rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink-2)]">
            فهرست کامل
          </Link>
        </section>
      </div>

      <section className="card p-4">
        <h2 className="mb-2.5 text-[13.5px] font-extrabold">آخرین رویدادها</h2>
        {recentLogs.length ? (
          <ul className="space-y-1">
            {recentLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11.5px]">
                <span className="font-semibold">{labelForAction(log.action)}</span>
                <span className="text-[10.5px] text-[var(--ink-4)]">
                  {log.actor ? <span className="ltr numeric">{log.actor.phone}</span> : "سامانه"} · {datetimeFa(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[11.5px] text-[var(--ink-4)]">رویدادی ثبت نشده است.</p>
        )}
      </section>
    </div>
  );
}

function labelForAction(action: string): string {
  const map: Record<string, string> = {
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
  return map[action] || action;
}
