import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings, publicSettings } from "@/lib/settings";
import { Badge } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { DonateButton } from "@/components/donate-button";
import { LandingDemo } from "@/components/landing/landing-demo";
import { faDigits } from "@/lib/fa";

export const dynamic = "force-dynamic";

const features = [
  {
    title: "ویزارد چهار مرحله‌ای",
    body: "از مشخصات گزارش تا خروجی: چهار قدم با پیشرفت قابل‌دیدن، آمار زنده و افزودن خودکار تسک‌ها به میز کار.",
    icon: "sparkles"
  },
  {
    title: "ورودی سریع، تشخیص هوشمند",
    body: "هر خط یک تسک. وضعیت، ساعت، درصد، پروژه، مسئول، مانع و گام بعدی خودکار از متن بیرون کشیده می‌شود.",
    icon: "sparkles"
  },
  {
    title: "بیست قانون نگارش",
    body: "قوانین ساختاری آفلاین اجرا می‌شوند: ارقام فارسی، حذف ضمیر اول‌شخص، مانع همراه راهکار، جمع‌بندی با آمار.",
    icon: "rules"
  },
  {
    title: "سه قالب آماده",
    body: "گزارش روزانه‌ی کامل، خلاصه‌ی مدیریتی و گزارش کار اداری شش‌بخشی — همه با یک کلیک.",
    icon: "preview"
  },
  {
    title: "خروجی چندگانه",
    body: "کپی متن، مارک‌داون، CSV برای اکسل، اشتراک تلگرام و واتس‌اپ، ارسال با رایانامه و چاپ تمیز.",
    icon: "share"
  },
  {
    title: "تور آموزشی تعاملی",
    body: "هشت قدم با تمرین واقعی و پیشرفت ذخیره‌شده؛ اولین گزارش را با راهنمایی گام‌به‌گام بساز.",
    icon: "history"
  }
];

const iconPaths: Record<string, React.ReactNode> = {
  sparkles: <path d="M12 3.5 13.6 8.4 18.5 10 13.6 11.6 12 16.5 10.4 11.6 5.5 10 10.4 8.4zM18.5 15.5 19.3 18l2.2.8-2.2.8-.8 2.4-.8-2.4-2.2-.8 2.2-.8zM5 3l.6 1.8L7.4 5.4l-1.8.6L5 7.8l-.6-1.8-1.8-.6 1.8-.6z" />,
  rules: (
    <>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h8M16 18h4" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="14" cy="18" r="2" />
    </>
  ),
  preview: (
    <>
      <path d="M14 2.8H6v18.4h12V6.8z" />
      <path d="M14 2.8v4h4" />
      <path d="M9 11h6M9 14.6h6M9 18.2h3.5" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.6 6.6-3.8M8.7 13.4l6.6 3.8" />
    </>
  ),
  sheet: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M3.5 9h17M3.5 15h17M9.5 3.5v17M15 3.5v17" />
    </>
  ),
  history: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 4.5V10H9" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  )
};

export default async function LandingPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  const pub = publicSettings(settings);
  const isLoggedIn = Boolean(user);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="aurora" aria-hidden="true" />

      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--canvas)_86%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label={`${pub.siteName}، صفحه‌ی اصلی`}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand)] text-[var(--brand-ink)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2.8h8.2L19 7.6v13.6H6z" />
                <path d="M14.2 2.8v4.8H19" />
                <path d="M9 11.6h5.4M9 15.2h3.8" />
                <path d="m9.2 18.6 1.2 1.2 2.4-2.6" />
              </svg>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[15px] font-extrabold">{pub.siteName}</span>
              <span className="hidden text-[10.5px] text-[var(--ink-3)] sm:block">{pub.siteTagline}</span>
            </span>
          </Link>

          <nav className="mr-4 hidden items-center gap-1 md:flex" aria-label="ناوبری اصلی">
            <a className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]" href="#features">امکانات</a>
            <a className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]" href="#how">چطور کار می‌کند</a>
            <a className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]" href="#pricing">هزینه</a>
            <a className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]" href="#faq">پرسش‌ها</a>
          </nav>

          <div className="flex-1" />
          <ThemeToggle />
          {pub.donation.enabled ? <DonateButton donation={pub.donation} compact /> : null}
          {isLoggedIn ? (
            <Button asChild variant="primary" size="sm" className="hidden sm:inline-flex">
              <Link href="/app">رفتن به میز کار</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">ورود</Link>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link href="/login?mode=register">شروع رایگان</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10">
        {/* ------------------------------- hero ------------------------------- */}
        <section className="mx-auto max-w-6xl px-4 pb-8 pt-12 sm:px-6 sm:pt-16 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
            <div className="animate-fade-up">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1 text-[11.5px] font-semibold text-[var(--ink-2)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                رایگان، برای همیشه — بدون نصب
              </div>
              <h1 className="display-1">
                تسک‌ها را بریز،
                <br />
                <span className="text-[var(--brand)]">گزارش تمیز</span> تحویل بگیر.
              </h1>
              <p className="lede mt-5 max-w-xl">
                گزارش‌یار کارهای پراکنده‌ی روز را می‌گیرد و به یک گزارش فارسی، مرتب و آماده‌ی ارسال تبدیل می‌کند.
                ورودی سریع، قوانین نگارش و سه قالب آماده — در مرورگر، بدون اکسل و بدون نوشتن از صفر.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="primary">
                  <Link href={isLoggedIn ? "/app" : "/login?mode=register"}>
                    {isLoggedIn ? "ادامه در میز کار" : "شروع رایگان"}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href={isLoggedIn ? "/wizard" : "/login?mode=register&next=/wizard"}>ویزارد گزارش</Link>
                </Button>
                <Button asChild size="lg" variant="ghost">
                  <Link href="#demo">دیدن نمونه‌ی گزارش</Link>
                </Button>
              </div>

              <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3 text-center">
                {[
                  { value: "۲۰", label: "قانون نگارش" },
                  { value: "۳", label: "قالب گزارش" },
                  { value: "۶", label: "نوع خروجی" }
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5">
                    <dt className="text-[11px] text-[var(--ink-3)]">{item.label}</dt>
                    <dd className="numeric mt-0.5 text-xl font-extrabold">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="animate-fade-up">
              <LandingDemo />
            </div>
          </div>
        </section>

        {/* ------------------------------ features ---------------------------- */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="kicker">امکانات</p>
            <h2 className="display-2 mt-2">هر چیزی که برای یک گزارش روزانه‌ی خوب لازم داری</h2>
            <p className="lede mt-3">
              از تایپ سریع تا خروجی آماده؛ همه‌ی مسیر ساخت گزارش در یک صفحه، بدون افزونه و بدون حساب سازمانی.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="card group p-5 transition-shadow hover:shadow-[0_16px_40px_-24px_rgb(9_20_16/0.35)]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                    {iconPaths[feature.icon]}
                  </svg>
                </span>
                <h3 className="mt-3.5 text-[15px] font-bold">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------- how -------------------------------- */}
        <section id="how" className="border-y border-[var(--line)] bg-[var(--surface-2)] scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="kicker">سه گام</p>
              <h2 className="display-2 mt-2">از خط‌خطی تا گزارش آماده، چند دقیقه</h2>
            </div>

            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                { n: "۱", t: "بریز", d: "متن، فایل اکسل یا چند خط ساده را بچسبان. هر خط یک تسک می‌شود و جزئیاتش خودکار جدا می‌شود." },
                { n: "۲", t: "مرتب کن", d: "وضعیت، ساعت، درصد و مانع‌ها را اصلاح کن. هشدارهای نگارشی همان‌جا نشان داده می‌شوند." },
                { n: "۳", t: "خروجی بگیر", d: "قالب را انتخاب کن و متن، مارک‌داون، CSV یا نسخه‌ی چاپی را بردار." }
              ].map((step) => (
                <li key={step.n} className="card p-5">
                  <span className="numeric grid h-9 w-9 place-items-center rounded-full bg-[var(--brand)] text-sm font-extrabold text-[var(--brand-ink)]">
                    {step.n}
                  </span>
                  <h3 className="mt-3 text-[15px] font-bold">{step.t}</h3>
                  <p className="mt-1.5 text-[13px] leading-7 text-[var(--ink-2)]">{step.d}</p>
                </li>
              ))}
            </ol>

            <div id="demo" className="mt-10 scroll-mt-24">
              <div className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
                  <div className="text-[13px] font-bold">نمونه‌ی گزارش روزانه</div>
                  <Badge tone="brand">قالب پیش‌فرض</Badge>
                </div>
                <div className="p-4 sm:p-5">
                  <pre className="paper max-h-[340px] overflow-auto p-4 text-[12.5px] leading-7 font-[inherit] whitespace-pre-wrap">{`گزارش روزانه — ${faDigits("1405")} … 

نویسنده: سارا محمدی | سمت: کارشناس محصول | تیم: توسعه

✅ انجام‌شده
۱. پیاده‌سازی مرحله‌ی ورود کاربران — تکمیل‌شده — ۱۰۰٪ — ۳ ساعت — چک‌لیست: ۳ از ۳
۲. رفع خطای خروجی گرفتن از گزارش ماهانه — ۱٫۵ ساعت

🔄 در حال انجام
۳. توسعه‌ی داشبورد مدیریتی — پیشرفت ۶۰٪ — ۴ ساعت — چک‌لیست: ۱ از ۳

⛔ موانع و نیازمند اقدام
۴. اتصال به سرویس احراز هویت — مانع: دسترسی به کلیدهای محیط تولید؛ اقدام بعدی: هماهنگی با تیم زیرساخت

📌 برنامه‌ی فردا
۵. تست یکپارچه‌ی فرایند پرداخت انجام خواهد شد.`}</pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------ pricing ----------------------------- */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="kicker">هزینه</p>
            <h2 className="display-2 mt-2">همه‌چیز رایگان، جز هوش مصنوعی</h2>
            <p className="lede mt-3">
              ساخت تسک، قوانین نگارش، گزارش و خروجی‌ها هیچ محدودیتی ندارد و رایگان است.
              بازنویسی هوشمند سه روز اول آزمایشی است و بعد از آن با حمایت مالی ادامه پیدا می‌کند.
            </p>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-2">
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">استفاده‌ی کامل</h3>
                <Badge tone="ok">همیشه رایگان</Badge>
              </div>
              <p className="mt-2 text-[13px] text-[var(--ink-2)]">برای هر تعداد تسک و گزارش، بدون محدودیت زمانی.</p>
              <ul className="mt-4 space-y-2 text-[13px]">
                {["ورودی سریع و تشخیص خودکار", "بیست قانون نگارش و قانون سفارشی", "سه قالب گزارش", "ایمپورت اکسل و خروجی CSV", "تاریخچه و پشتیبان JSON", "همگام‌سازی بین دستگاه‌ها"].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <svg viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-[var(--ok)]" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="m4.5 12.5 5 5 10-11" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card relative overflow-hidden border-[var(--brand)]/40 p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">بازنویسی هوشمند</h3>
                <Badge tone="brand">۳ روز آزمایشی</Badge>
              </div>
              <p className="mt-2 text-[13px] text-[var(--ink-2)]">
                بازنویسی عنوان‌ها با لحن اداری سمت سرور انجام می‌شود؛ کلید سرویس هرگز به مرورگر نمی‌رود.
              </p>
              <ul className="mt-4 space-y-2 text-[13px]">
                {["سه روز کامل رایگان", "بازنویسی با شاهد و عدد", "پیشنهاد قبل/بعد با تأیید تو", "ادامه با حمایت مالی، بدون اشتراک اجباری"].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <svg viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-[var(--brand)]" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="m4.5 12.5 5 5 10-11" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {pub.donation.enabled ? (
                <div className="mt-5">
                  <DonateButton donation={pub.donation} />
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* -------------------------------- faq ------------------------------- */}
        <section id="faq" className="border-t border-[var(--line)] bg-[var(--surface-2)] scroll-mt-20">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
            <div className="text-center">
              <p className="kicker">پرسش‌های رایج</p>
              <h2 className="display-2 mt-2">چیزهایی که ممکن است بپرسی</h2>
            </div>
            <div className="mt-8 space-y-2.5">
              {[
                {
                  q: "داده‌های من کجا ذخیره می‌شود؟",
                  a: "روی سرور همین سامانه و مخصوص حساب خودت. هر گزارش و تسک فقط با نشست خودت خوانده می‌شود و پشتیبان JSON همیشه در دسترس است."
                },
                {
                  q: "برای ورود رمز لازم است؟",
                  a: "نه. ورود با کد یک‌بارمصرف پیامکی است. اگر بخواهی می‌توانی رمز هم بگذاری تا بدون انتظار پیامک وارد شوی؛ بازیابی رمز هم با همان کد انجام می‌شود."
                },
                {
                  q: "آیا برای استفاده از هوش مصنوعی باید پول بدهم؟",
                  a: "سه روز اول رایگان است. بعد از آن بازنویسی هوشمند با حمایت مالی ادامه پیدا می‌کند؛ بقیه‌ی برنامه رایگان و بدون محدودیت می‌ماند."
                },
                {
                  q: "کار بدون اینترنت هم ممکن است؟",
                  a: "بله. قوانین ساختاری و ساخت گزارش کاملاً سمت مرورگر اجرا می‌شوند؛ فقط بازنویسی هوشمند به شبکه نیاز دارد."
                },
                {
                  q: "خروجی را چطور به تیم بدهم؟",
                  a: "متن آماده، مارک‌داون، فایل CSV برای اکسل، اشتراک سریع در تلگرام/واتس‌اپ، ارسال با رایانامه و نسخه‌ی چاپی."
                }
              ].map((item) => (
                <details key={item.q} className="card group px-4 py-3 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-bold">
                    {item.q}
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[var(--ink-3)] transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="mt-2.5 text-[13px] leading-7 text-[var(--ink-2)]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------- cta -------------------------------- */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="card relative overflow-hidden border-[var(--brand)]/30 px-6 py-10 text-center sm:px-10">
            <div className="aurora" aria-hidden="true" />
            <div className="relative z-10">
              <h2 className="display-2">امروز گزارش را در چند دقیقه بنویس</h2>
              <p className="lede mx-auto mt-2.5 max-w-xl">
                حساب رایگان بساز، اولین گزارش را همین حالا بساز و بعد تصمیم بگیر.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" variant="primary">
                  <Link href={isLoggedIn ? "/app" : "/login?mode=register"}>{isLoggedIn ? "رفتن به میز کار" : "شروع رایگان"}</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/login">ورود با کد</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-extrabold">{pub.siteName}</div>
            <p className="mt-1 max-w-sm text-[12px] leading-6 text-[var(--ink-3)]">{pub.siteTagline}</p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-[var(--ink-2)]" aria-label="پیوندهای پانوشت">
            <Link className="hover:text-[var(--ink)]" href="/login">ورود</Link>
            <Link className="hover:text-[var(--ink)]" href="/login?mode=register">ثبت‌نام</Link>
            <Link className="hover:text-[var(--ink)]" href="/privacy">حریم خصوصی</Link>
            <Link className="hover:text-[var(--ink)]" href="/terms">شرایط استفاده</Link>
            {pub.supportPhone ? (
              <a className="ltr hover:text-[var(--ink)]" href={`tel:${pub.supportPhone}`}>
                {faDigits(pub.supportPhone)}
              </a>
            ) : null}
          </nav>
        </div>
        <div className="border-t border-[var(--line)] px-4 py-4 text-center text-[11.5px] text-[var(--ink-4)]">
          ساخته‌شده برای اینکه نوشتن گزارش روزانه، از یک کار خسته‌کننده به یک کار سریع تبدیل شود.
        </div>
      </footer>
    </div>
  );
}
