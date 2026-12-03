import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { sanitizeWorkspace, workspaceStats } from "@/lib/workspace";
import { buildReport, warningCount, type EngineCtx } from "@/lib/engine/report";
import { aiStatusFor } from "@/lib/ai";
import { getSettings } from "@/lib/settings";
import { Badge } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { faDigits, formatNum, jalaliLabel, todayJalali, datetimeFa } from "@/lib/fa";
import { ArrowUpRight, Sparkles, ListTodo, FilePlus2 } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "داشبورد" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ forbidden?: string }> }) {
  const user = await requireUser("/dashboard");
  const params = await searchParams;
  const [record, settings, ai] = await Promise.all([
    prisma.workspace.findUnique({ where: { userId: user.id } }),
    getSettings(),
    aiStatusFor(user.id)
  ]);

  const data = record ? sanitizeWorkspace(record.data) : null;
  const tasks = data?.tasks ?? [];
  const stats = workspaceStats(tasks);
  const engineCtx: EngineCtx = {
    settings: data?.settings ?? sanitizeWorkspace({}).settings,
    tasks,
    projects: data?.projects ?? [],
    rules: data?.rules ?? []
  };
  const report = data ? buildReport(engineCtx) : null;
  const warnings = data ? warningCount(engineCtx) : 0;
  const recent = (data?.history ?? []).slice(0, 3);
  const today = todayJalali();

  const greeting = user.name ? `سلام ${user.name}` : "سلام";

  return (
    <div className="mx-auto max-w-[1180px] px-3 py-5 sm:px-5">
      {params.forbidden ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--warn)]/40 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] px-3.5 py-2.5 text-[12.5px] leading-6"
        >
          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[var(--warn)] text-[10px] font-bold text-black">!</span>
          <span>دسترسی به پنل مدیریت برای این حساب مجاز نیست. اگر فکر می‌کنی اشتباهی رخ داده، با پشتیبانی تماس بگیر.</span>
        </div>
      ) : null}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">{jalaliLabel(today, true, true)}</p>
          <h1 className="display-2 mt-0.5">{greeting}؛ امروز چه خبر؟</h1>
          <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
            {stats.total ? `${faDigits(stats.total)} تسک داری؛ ${faDigits(stats.done)} انجام شده و ${faDigits(stats.blocked)} مسدود.` : "هنوز تسکی نداری؛ با یک خط شروع کن."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/app?tab=history">
              <FilePlus2 className="h-3.5 w-3.5" />
              تاریخچه
            </Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link href="/app">
              <ListTodo className="h-3.5 w-3.5" />
              رفتن به میز کار
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "تسک‌ها", value: stats.total, hint: `${faDigits(stats.projects)} پروژه` },
          { label: "انجام‌شده", value: stats.done, hint: stats.total ? `${faDigits(Math.round((stats.done / stats.total) * 100))}٪ تکمیل` : "—" },
          { label: "ساعت ثبت‌شده", value: formatNum(stats.hours), hint: "جمع ساعت این هفته" },
          { label: "نیازمند توجه", value: stats.blocked + warnings, hint: `${faDigits(stats.blocked)} مانع · ${faDigits(warnings)} هشدار` }
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <div className="text-[11.5px] text-[var(--ink-3)]">{item.label}</div>
            <div className="numeric mt-1 text-2xl font-extrabold">{typeof item.value === "number" ? faDigits(item.value) : item.value}</div>
            <div className="mt-0.5 text-[11px] text-[var(--ink-4)]">{item.hint}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[13.5px] font-extrabold">گزارش امروز</h2>
            {report ? <Badge tone="brand">{report.template === "brief" ? "خلاصه" : report.template === "admin" ? "اداری" : "روزانه"}</Badge> : null}
          </div>

          {/* قدم بعدی: جای آمار خالی، کاربر می‌داند دقیقاً چه کاری انجام دهد */}
          {stats.total > 0 && (stats.blocked > 0 || warnings > 0) ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--warn)]/35 bg-[color-mix(in_srgb,var(--warn)_10%,transparent)] px-3 py-2.5">
              <p className="min-w-0 text-[12px] leading-6">
                <b>{faDigits(stats.blocked + warnings)} مورد</b> نیاز به رسیدگی دارد تا گزارش بدون هشدار ارسال شود.
              </p>
              <Button asChild variant="secondary" size="sm">
                <Link href={stats.blocked > 0 ? "/app?tab=tasks&filter=blocked" : "/app?tab=tasks"}>
                  رسیدگی
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ) : null}

          {stats.total > 0 && stats.hours === 0 ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2.5">
              <p className="min-w-0 text-[12px] leading-6 text-[var(--ink-2)]">
                هنوز ساعتی ثبت نکرده‌ای؛ با آن، گزارش دقیق‌تر و قابل اتکاتر می‌شود.
              </p>
              <Button asChild variant="ghost" size="sm">
                <Link href="/app?tab=tasks">افزودن ساعت</Link>
              </Button>
            </div>
          ) : null}

          {!stats.total ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-8 text-center">
              <p className="text-[13px] font-bold">میز کار خالی است.</p>
              <p className="mt-1 text-[12px] text-[var(--ink-3)]">چند تسک بنویس تا گزارش همین‌جا آماده شود.</p>
              <Button asChild variant="primary" size="sm" className="mt-3">
                <Link href="/app">شروع نوشتن</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "انجام‌شده", value: report?.counts.done ?? 0 },
                  { label: "در حال انجام", value: report?.counts.doing ?? 0 },
                  { label: "موانع", value: report?.counts.blocked ?? 0 },
                  { label: "برنامه‌ی فردا", value: report?.counts.planned ?? 0 }
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-[var(--surface-2)] px-2.5 py-2 text-center">
                    <div className="text-[10.5px] text-[var(--ink-3)]">{item.label}</div>
                    <div className="numeric mt-0.5 text-[15px] font-extrabold">{faDigits(item.value)}</div>
                  </div>
                ))}
              </div>
              <pre className="paper mt-3 max-h-[220px] overflow-auto whitespace-pre-wrap p-3.5 text-[11.5px] leading-6 font-[inherit]">
                {report?.text.slice(0, 900)}
              </pre>
              <div className="mt-2.5 flex justify-end">
                <Button asChild variant="soft" size="sm">
                  <Link href="/app?tab=preview">
                    دیدن و خروجی گرفتن
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </>
          )}
        </section>

        <div className="space-y-3">
          <section className="card p-4">
            <div className="flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[13px] font-extrabold">بازنویسی هوشمند</h2>
                {ai.allowed ? (
                  <p className="mt-1 text-[11.5px] leading-6 text-[var(--ink-3)]">
                    {ai.reason === "trial"
                      ? `${faDigits(ai.daysLeft)} روز از ${faDigits(ai.trialDays)} روز آزمایشی باقی مانده.`
                      : "دسترسی فعال است."}
                  </p>
                ) : (
                  <p className="mt-1 text-[11.5px] leading-6 text-[var(--ink-3)]">
                    {ai.reason === "expired"
                      ? "دورهٔ آزمایشی تمام شد؛ با حمایت مالی ادامه بده."
                      : ai.reason === "no-key"
                        ? "سرویس هوش مصنوعی هنوز تنظیم نشده است."
                        : "دسترسی فعال نیست."}
                  </p>
                )}
              </div>
            </div>
            {ai.allowed && ai.trialEndsAt ? (
              <div className="mt-2.5 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] text-[var(--ink-3)]">
                پایان دسترسی: {datetimeFa(ai.trialEndsAt).split("—")[0]?.trim()}
              </div>
            ) : null}
          </section>

          <section className="card p-4">
            <h2 className="mb-2 text-[13px] font-extrabold">آخرین گزارش‌ها</h2>
            {recent.length ? (
              <ul className="space-y-1.5">
                {recent.map((item) => (
                  <li key={item.id} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5">
                    <div className="truncate text-[12px] font-semibold">{item.title}</div>
                    <div className="text-[10.5px] text-[var(--ink-4)]">{item.dateLabel}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[11.5px] text-[var(--ink-4)]">گزارشی ذخیره نشده است.</p>
            )}
          </section>

          {settings.donationEnabled ? (
            <section className="card p-4">
              <h2 className="text-[13px] font-extrabold">{settings.donationTitle}</h2>
              <p className="mt-1 text-[11.5px] leading-6 text-[var(--ink-3)]">{settings.donationText}</p>
              <Button asChild variant="soft" size="sm" className="mt-2.5">
                <Link href="/profile#support">حمایت از پروژه</Link>
              </Button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
