import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "شرایط استفاده" };
export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <Link href="/" className="text-[12.5px] font-semibold text-[var(--brand)]">
          → بازگشت
        </Link>
        <ThemeToggle />
      </div>

      <h1 className="display-2">شرایط استفاده</h1>
      <p className="mt-2 text-[12.5px] text-[var(--ink-3)]">آخرین به‌روزرسانی: آذر ۱۴۰۵</p>

      <div className="mt-5 space-y-3 text-[13px] leading-7 text-[var(--ink-2)]">
        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">سرویس</h2>
          <p>
            {settings.siteName} ابزاری برای ساختن گزارش کاری روزانه است. استفاده از امکانات پایه (تسک، قوانین نگارش،
            قالب‌ها و خروجی‌ها) رایگان و بدون محدودیت زمانی است.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">حساب کاربری</h2>
          <ul className="list-inside list-disc space-y-1">
            <li>شماره‌ی موبایل باید متعلق به خودت باشد.</li>
            <li>مسئولیت حفظ رمز و نشست ورود با توست.</li>
            <li>استفاده‌ی خودکار، اسکریپتی یا تلاش برای دور زدن محدودیت‌ها مجاز نیست.</li>
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">هوش مصنوعی</h2>
          <p>
            بازنویسی هوشمند در دوره‌ی آزمایشی {settings.aiTrialDays} روزه رایگان است. پس از پایان این دوره، ادامه‌ی استفاده از این
            قابلیت مشروط به حمایت مالی است. سایر بخش‌های برنامه بدون هزینه می‌مانند. هزینه‌ی سرویس هوش مصنوعی مستقل از
            گزارش‌یار است و پروژه تعهدی نسبت به کیفیت خروجی مدل‌های شخص ثالث ندارد.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">حمایت مالی</h2>
          <p>
            حمایت‌ها داوطلبانه است و ماهیت خرید خدمت ندارد. هیچ تعهدی برای بازگشت وجه یا سطح خاصی از سرویس ایجاد نمی‌کند.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">محدودیت مسئولیت</h2>
          <p>
            گزارش تولیدشده ابزار کمکی است و مسئولیت صحت نهایی متن و ارسال آن با کاربر است. سرویس «همان‌گونه که هست»
            ارائه می‌شود و برای قطعی موقت، از دست رفتن داده به‌دلیل پاک‌کردن مرورگر یا خطای ارسال پیامک مسئولیتی نمی‌پذیرد؛
            پشتیبان‌گیری منظم توصیه می‌شود.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">تغییر شرایط</h2>
          <p>
            اگر این شرایط تغییر کند، نسخه‌ی تازه در همین صفحه منتشر می‌شود. ادامه‌ی استفاده به معنای پذیرش نسخه‌ی
            جدید است.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">تماس</h2>
          <p>
            پرسش‌ها: {settings.supportPhone ? <a className="link ltr" href={`tel:${settings.supportPhone}`}>{settings.supportPhone}</a> : "پشتیبانی سامانه"}
          </p>
        </section>
      </div>
    </div>
  );
}
