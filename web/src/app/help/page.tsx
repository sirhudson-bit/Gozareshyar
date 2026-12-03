import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSettings } from "@/lib/settings";
import { GuidedTour } from "@/components/app/guided-tour";

export const metadata = { title: "راهنما و تور آموزشی" };

export default async function HelpPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="mx-auto max-w-[1120px] px-3 py-6 sm:px-5">
      <div className="mb-4 flex items-center justify-between">
        <Link href={user ? "/dashboard" : "/"} className="text-[12.5px] font-semibold text-[var(--brand)]">
          → بازگشت
        </Link>
        <ThemeToggle />
      </div>

      <header className="mb-5">
        <p className="kicker">راهنما</p>
        <h1 className="display-2 mt-0.5">تور آموزشی تعاملی گزارش‌یار</h1>
        <p className="lede mt-1.5">قدم‌به‌قدم انجام بده؛ هر قدم یک تمرین یا یک لینک واقعی دارد. پیشرفتت ذخیره می‌شود.</p>
      </header>

      {user ? (
        <GuidedTour isAdmin={isAdmin} />
      ) : (
        <section className="card p-5">
          <h2 className="text-[14px] font-extrabold">این تور برای کاربران واردشده فعال است</h2>
          <p className="mt-1.5 text-[12.5px] leading-7 text-[var(--ink-2)]">
            با شمارهٔ موبایل و کد یک‌بارمصرف وارد شو تا تور تعاملی، همراه با تمرین‌ها و پیشرفت، برایت باز شود.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/login" className="rounded-xl bg-[var(--brand)] px-4 py-2 text-[12.5px] font-bold text-[var(--brand-ink)]">
              ورود / ثبت‌نام
            </Link>
            <Link href="/" className="rounded-xl border border-[var(--line)] px-4 py-2 text-[12.5px] font-bold">
              صفحهٔ معرفی
            </Link>
          </div>
        </section>
      )}

      {/* دانستنی‌های ثابت */}
      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="text-[13.5px] font-extrabold">الگوی ورودی سریع</h2>
          <p className="mt-1 text-[12px] leading-6 text-[var(--ink-3)]">هر خط یک تسک؛ بخش‌ها را با «—» جدا کن:</p>
          <pre className="paper mt-2 overflow-auto p-3 text-[11.5px] leading-7 font-[inherit] whitespace-pre-wrap">{`پیاده‌سازی صفحه‌ی ورود — انجام شد — ۳ ساعت — پروژه: سامانه‌ی داخلی
توسعه‌ی داشبورد — در حال انجام — ۶۰٪ — مسئول: سارا
رفع خطای گزارش — ۱٫۵ ساعت
اتصال به درگاه — مسدود — مانع: کلید تولید — گام بعدی: هماهنگی با زیرساخت`}</pre>
        </section>

        <section className="card p-4">
          <h2 className="text-[13.5px] font-extrabold">پرسش‌های پرتکرار</h2>
          <dl className="mt-2 space-y-2 text-[12px] leading-6">
            <div>
              <dt className="font-bold">بدون رمز می‌شود وارد شد؟</dt>
              <dd className="text-[var(--ink-3)]">بله؛ ورود پیش‌فرض با کد پیامکی است. رمز اختیاری است و بازیابی‌اش هم با همان کد انجام می‌شود.</dd>
            </div>
            <div>
              <dt className="font-bold">داده‌ها کجا ذخیره می‌شوند؟</dt>
              <dd className="text-[var(--ink-3)]">روی حساب خودت در سرور؛ با هر دستگاهی وارد شوی همان داده را می‌بینی. پشتیبان JSON هم داری.</dd>
            </div>
            <div>
              <dt className="font-bold">چه چیزی پولی است؟</dt>
              <dd className="text-[var(--ink-3)]">
                فقط بازنویسی هوشمند. {settings.aiTrialDays} روز اول رایگان است و بعد با حمایت مالی ادامه می‌یابد.
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {settings.supportPhone ? (
        <p className="mt-5 text-center text-[12px] text-[var(--ink-3)]">
          پشتیبانی:{" "}
          <a className="link ltr" href={`tel:${settings.supportPhone}`}>
            {settings.supportPhone}
          </a>
        </p>
      ) : null}
    </div>
  );
}
