import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSettings, publicSettings, smsReady } from "@/lib/settings";
import { AuthCard } from "@/components/auth/auth-card";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";

export const metadata = { title: "ورود و ثبت‌نام" };

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ mode?: string; next?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const next = params.next && params.next.startsWith("/") && !params.next.startsWith("//") ? params.next : "/dashboard";
  if (user) redirect(next);

  const settings = await getSettings();
  const pub = publicSettings(settings);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="aurora" aria-hidden="true" />

      <header className="relative z-20 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand)] text-[var(--brand-ink)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2.8h8.2L19 7.6v13.6H6z" />
                <path d="M14.2 2.8v4.8H19" />
                <path d="M9 11.6h5.4M9 15.2h3.8" />
                <path d="m9.2 18.6 1.2 1.2 2.4-2.6" />
              </svg>
            </span>
            <span className="text-[15px] font-extrabold">{pub.siteName}</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_auto]">
        <div className="hidden lg:block">
          <h2 className="display-2 max-w-md" style={{ textWrap: "balance" }}>
            گزارش روزانه‌ات را از همین‌جا شروع کن
          </h2>
          <p className="lede mt-3 max-w-md">
            حساب با شماره‌ی موبایل ساخته می‌شود، بدون رمز. تسک‌ها، قوانین نگارش، پروژه‌ها و تاریخچه‌ی گزارش‌ها
            روی حساب خودت ذخیره می‌شوند و بین دستگاه‌ها همگام می‌مانند.
          </p>
          <ul className="mt-7 space-y-3">
            {[
              "ورود با کد یک‌بارمصرف پیامکی، بدون رمز",
              "قوانین نگارش و قالب‌های آماده، همان اول کار",
              "پشتیبان JSON و بازیابی کامل فضای کاری",
              "بازنویسی هوشمند سه روز رایگان"
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13.5px]">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="m5 12.5 4.5 4.5L19 7" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-center lg:justify-end">
          <AuthCard
            initialMode={params.mode === "register" ? "register" : "login"}
            next={next}
            smsUnavailable={!smsReady(settings)}
          />
        </div>
      </main>
    </div>
  );
}
