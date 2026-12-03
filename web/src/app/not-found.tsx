import Link from "next/link";
import { FileQuestion } from "lucide-react";

export const metadata = { title: "صفحه پیدا نشد" };

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-clip px-4">
      <div className="aurora" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
          <FileQuestion className="h-7 w-7" />
        </span>
        <p className="numeric mt-4 text-3xl font-extrabold tracking-tight">۴۰۴</p>
        <h1 className="mt-1 text-lg font-extrabold">این نشانی وجود ندارد</h1>
        <p className="mt-2 text-[12.5px] leading-6 text-[var(--ink-3)]">
          ممکن است لینک قدیمی باشد یا آدرس اشتباه تایپ شده باشد. از این‌جا ادامه بده:
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link href="/" className="rounded-xl bg-[var(--brand)] px-4 py-2 text-[12.5px] font-bold text-[var(--brand-ink)]">
            صفحهٔ اصلی
          </Link>
          <Link href="/dashboard" className="rounded-xl border border-[var(--line)] px-4 py-2 text-[12.5px] font-bold">
            میز کار
          </Link>
          <Link href="/help" className="rounded-xl border border-[var(--line)] px-4 py-2 text-[12.5px] font-bold">
            راهنما
          </Link>
        </div>
      </div>
    </div>
  );
}
