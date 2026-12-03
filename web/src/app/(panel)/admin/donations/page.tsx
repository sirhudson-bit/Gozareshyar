import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { faDigits, datetimeFa } from "@/lib/fa";
import { Badge } from "@/components/ui/field";

export const dynamic = "force-dynamic";
export const metadata = { title: "حمایت‌ها" };

export default async function AdminDonationsPage() {
  await requireAdmin();
  const [total, recent] = await Promise.all([
    prisma.donation.aggregate({ _sum: { amount: true }, _count: true }),
    prisma.donation.findMany({ orderBy: { createdAt: "desc" }, take: 60 })
  ]);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <div className="text-[11.5px] text-[var(--ink-3)]">جمع مبالغ ثبت‌شده</div>
          <div className="numeric mt-1 text-xl font-extrabold">
            {faDigits((total._sum.amount || 0).toLocaleString("en-US"))}
            <span className="mr-1 text-[12px] font-normal text-[var(--ink-3)]">تومان</span>
          </div>
        </div>
        <div className="card p-4">
          <div className="text-[11.5px] text-[var(--ink-3)]">تعداد ثبت‌ها</div>
          <div className="numeric mt-1 text-xl font-extrabold">{faDigits(total._count)}</div>
        </div>
        <div className="card p-4">
          <div className="text-[11.5px] text-[var(--ink-3)]">توضیح</div>
          <p className="mt-1 text-[11.5px] leading-6 text-[var(--ink-3)]">
            چون درگاه پرداخت وجود ندارد، این‌ها «قصد حمایت» ثبت‌شده از دکمه‌های سایت است، نه تراکنش تأییدشده.
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-[12px]">
            <thead className="bg-[var(--surface-2)] text-[11px] text-[var(--ink-3)]">
              <tr>
                <th className="px-3 py-2 font-semibold">مبلغ</th>
                <th className="px-3 py-2 font-semibold">روش</th>
                <th className="px-3 py-2 font-semibold">یادداشت</th>
                <th className="px-3 py-2 font-semibold">زمان</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center text-[var(--ink-4)]">حمایتی ثبت نشده است.</td>
                </tr>
              ) : (
                recent.map((item) => (
                  <tr key={item.id} className="border-t border-[var(--line)]">
                    <td className="numeric px-3 py-1.5 font-semibold">{item.amount ? faDigits(item.amount.toLocaleString("en-US")) : "—"}</td>
                    <td className="px-3 py-1.5"><Badge>{item.method}</Badge></td>
                    <td className="max-w-[240px] truncate px-3 py-1.5 text-[var(--ink-3)]">{item.note || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-[10.5px] text-[var(--ink-4)]">{datetimeFa(item.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
