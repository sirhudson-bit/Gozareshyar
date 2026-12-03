import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "حریم خصوصی" };
export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <Link href="/" className="text-[12.5px] font-semibold text-[var(--brand)]">
          → بازگشت
        </Link>
        <ThemeToggle />
      </div>

      <h1 className="display-2">حریم خصوصی</h1>
      <p className="mt-2 text-[12.5px] text-[var(--ink-3)]">آخرین به‌روزرسانی: آذر ۱۴۰۵</p>

      <div className="mt-5 space-y-3 text-[13px] leading-7 text-[var(--ink-2)]">
        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">چه داده‌ای نگه می‌داریم</h2>
          <ul className="list-inside list-disc space-y-1">
            <li>شماره‌ی موبایل و نامی که خودت وارد می‌کنی.</li>
            <li>تسک‌ها، پروژه‌ها، قوانین نگارش، تنظیمات و تاریخچه‌ی گزارش‌ها که در فضای کاری خودت ذخیره می‌شوند.</li>
            <li>لاگ امنیتی: زمان ورود، نشست‌ها و نشانی شبکه برای محافظت از حساب.</li>
            <li>لاگ ارسال پیامک (شماره، وضعیت تحویل). متن کد تأیید در این لاگ ذخیره نمی‌شود.</li>
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">چه کاری نمی‌کنیم</h2>
          <ul className="list-inside list-disc space-y-1">
            <li>داده‌ی تو را به فروش نمی‌رسانیم و برای تبلیغات استفاده نمی‌کنیم.</li>
            <li>متن تسک‌هایت را بدون اقدام صریح خودت به سرویس بیرونی نمی‌فرستیم.</li>
            <li>هیچ تحلیل رفتاری یا ردیاب تبلیغاتی روی صفحات نصب نیست.</li>
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">هوش مصنوعی</h2>
          <p>
            بازنویسی هوشمند فقط با تأیید تو اجرا می‌شود و تنها عنوان، وضعیت و دسته‌بندی تسک‌ها به سرویس فرستاده می‌شود.
            متن خام، موانع، نام‌ها و کل گزارش ارسال نمی‌شوند. کلید سرویس روی سرور می‌ماند و به مرورگر نمی‌رود.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">پیامک</h2>
          <p>
            شماره‌ی موبایل فقط برای کد ورود، بازیابی رمز و پیام‌های ضروری سامانه استفاده می‌شود. هر کاربر فقط با تأیید
            دریافت کد می‌تواند وارد شود.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">نگهداری و حذف</h2>
          <p>
            داده‌ی فضای کاری تا وقتی حساب فعال است نگه داشته می‌شود. هر زمان بخواهی می‌توانی کپی پشتیبان بگیری و درخواست
            حذف حساب بدهی. پس از حذف، داده‌ی فضای کاری و نشست‌ها پاک می‌شوند و فقط لاگ‌های قانونی باقی می‌ماند.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">کوکی</h2>
          <p>
            فقط یک کوکی ضروری برای نگه‌داشتن نشست ورود و یک کوکی برای یادآوری پوسته (تاریک/روشن) استفاده می‌شود.
            هیچ کوکی تبلیغاتی وجود ندارد.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="mb-1.5 text-[14px] font-extrabold text-[var(--ink)]">تماس</h2>
          <p>
            برای هر پرسشی درباره‌ی داده‌ها با {settings.supportPhone ? <a className="link ltr" href={`tel:${settings.supportPhone}`}>{settings.supportPhone}</a> : "پشتیبانی سامانه"} در تماس باش.
          </p>
        </section>
      </div>
    </div>
  );
}
