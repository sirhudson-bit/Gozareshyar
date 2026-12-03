import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "راهنما" };

export default async function HelpPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <Link href={user ? "/dashboard" : "/"} className="text-[12.5px] font-semibold text-[var(--brand)]">
          → بازگشت
        </Link>
        <ThemeToggle />
      </div>

      <h1 className="display-2">راهنمای گزارش‌یار</h1>
      <p className="lede mt-2">هر چیزی که برای ساخت اولین گزارش لازم داری، در سه دقیقه.</p>

      <div className="mt-6 space-y-3">
        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">۱. ورود و ثبت‌نام</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">
            با شماره‌ی موبایل و کد یک‌بارمصرف وارد شو. رمز لازم نیست؛ اگر بخواهی می‌توانی از «پروفایل و امنیت» رمز بگذاری
            و بعد با رمز وارد شوی. بازیابی رمز هم با همان کد پیامکی انجام می‌شود.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">۲. ورودی سریع</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">
            هر خط یک تسک است. می‌توانی وضعیت، ساعت، درصد، پروژه، مسئول، مانع، گام بعدی و تاریخ را در همان خط بنویسی:
          </p>
          <pre className="paper mt-2.5 overflow-auto p-3 text-[12px] leading-7 font-[inherit] whitespace-pre-wrap">{`پیاده‌سازی صفحه‌ی ورود — انجام شد — ۳ ساعت — پروژه: سامانه‌ی داخلی
توسعه‌ی داشبورد — در حال انجام — ۶۰٪ — مسئول: سارا
رفع خطای گزارش — ۱٫۵ ساعت
تست پرداخت — فردا
اتصال به درگاه — مسدود — مانع: دسترسی به کلید تولید — گام بعدی: هماهنگی با زیرساخت`}</pre>
          <p className="mt-2 text-[12px] leading-6 text-[var(--ink-3)]">
            فایل اکسل یا CSF هم می‌شود: دکمه‌ی «فایل» را بزن یا فایل را روی کادر رها کن. ستون‌ها خودکار تشخیص داده می‌شوند.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">۳. گزارش و خروجی</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">
            در تب «گزارش و خروجی» قالب را انتخاب کن: گزارش روزانه‌ی کامل، خلاصه‌ی مدیریتی یا گزارش کار اداری.
            خروجی متن ساده، مارک‌داون، CSV برای اکسل، اشتراک تلگرام/واتس‌اپ، رایانامه و چاپ در دسترس است.
            با «ذخیره در تاریخچه» نسخه‌ای برای بعد می‌ماند.
          </p>
        </section>

        <section className="card p-5" id="ai">
          <h2 className="text-[15px] font-extrabold">۴. بازنویسی هوشمند و هزینه</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">
            ساخت تسک، قوانین نگارش، گزارش و خروجی‌ها رایگان است. بازنویسی هوشمند {settings.aiTrialDays} روز اول رایگان است و
            بعد از آن با حمایت مالی ادامه پیدا می‌کند. درخواست فقط شامل عنوان، وضعیت و دسته‌بندی تسک‌هاست؛ متن خام و موانع
            فرستاده نمی‌شوند و هر پیشنهاد را خودت قبول یا رد می‌کنی.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-extrabold">۵. داده‌ها و پشتیبان</h2>
          <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">
            داده‌ها روی حساب خودت ذخیره می‌شوند و با هر دستگاه دیگری هم می‌بینی. از تب «تاریخچه و تنظیمات» می‌توانی
            پشتیبان JSON بگیری یا بازیابی کنی. پاک‌کردن داده‌های مرورگر روی داده‌ی سرور اثری ندارد.
          </p>
        </section>
      </div>

      {settings.supportPhone ? (
        <p className="mt-5 text-center text-[12px] text-[var(--ink-3)]">
          پشتیبانی: <a className="link ltr" href={`tel:${settings.supportPhone}`}>{settings.supportPhone}</a>
        </p>
      ) : null}
    </div>
  );
}
