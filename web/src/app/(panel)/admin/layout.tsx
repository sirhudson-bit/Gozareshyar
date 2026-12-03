import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-[1180px] px-3 py-4 sm:px-5 sm:py-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">پنل مدیریت</p>
          <h1 className="text-xl font-extrabold">مدیریت گزارش‌یار</h1>
        </div>
        <Link href="/dashboard" className="text-[12.5px] font-semibold text-[var(--brand)]">
          → بازگشت به داشبورد
        </Link>
      </div>
      <AdminNav />
      <div className="mt-4">{children}</div>
    </div>
  );
}
