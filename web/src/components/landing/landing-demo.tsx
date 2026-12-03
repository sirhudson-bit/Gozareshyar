import { Badge } from "@/components/ui/field";
import { faDigits } from "@/lib/fa";

/** پیش‌نمایش زنده‌ی «ورودی سریع → گزارش» روی لندینگ، بدون تعامل و بدون JS سنگین. */
export function LandingDemo() {
  const tasks = [
    { status: "done", title: "پیاده‌سازی مرحله‌ی ورود کاربران", meta: "۳ ساعت · ۱۰۰٪" },
    { status: "doing", title: "توسعه‌ی داشبورد مدیریتی", meta: "پیشرفت ۶۰٪ · ۴ ساعت" },
    { status: "blocked", title: "اتصال به سرویس احراز هویت", meta: "مانع: کلید محیط تولید" },
    { status: "planned", title: "تست یکپارچه‌ی فرایند پرداخت", meta: "برنامه‌ی فردا" }
  ];
  const dots: Record<string, string> = {
    done: "bg-[var(--ok)]",
    doing: "bg-[var(--brand)]",
    blocked: "bg-[var(--danger)]",
    planned: "bg-[var(--warn)]"
  };

  return (
    <div className="relative">
      <div className="card overflow-hidden shadow-[0_28px_70px_-40px_rgb(9_20_16/0.55)]">
        <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--warn)]/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--ok)]/70" />
          <span className="mr-2 truncate text-[11px] text-[var(--ink-3)]">میز کار — گزارش روزانه</span>
          <span className="flex-1" />
          <Badge tone="brand">ذخیره شد</Badge>
        </div>

        <div className="grid gap-0 sm:grid-cols-[0.85fr_1.15fr]">
          <div className="border-b border-[var(--line)] p-3.5 sm:border-b-0 sm:border-l">
            <div className="mb-1.5 text-[11px] font-bold text-[var(--ink-3)]">ورودی سریع</div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-[11.5px] leading-6 text-[var(--ink-2)]">
              <div>پیاده‌سازی صفحه‌ی ورود — انجام شد — ۳ ساعت</div>
              <div>توسعه داشبورد — ۶۰٪</div>
              <div>تست پرداخت — فردا</div>
              <div>مانع: دسترسی به محیط آزمایشی</div>
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <span className="rounded-md bg-[var(--brand)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand-ink)]">تبدیل به تسک</span>
              <span className="rounded-md border border-[var(--line)] px-2.5 py-1 text-[10.5px] text-[var(--ink-3)]">تحلیل متن</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {[
                { label: "تسک‌ها", value: tasks.length },
                { label: "انجام‌شده", value: 1 },
                { label: "ساعت", value: 9 },
                { label: "نیازمند توجه", value: 1 }
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-[var(--line)] px-2 py-1.5 text-center">
                  <div className="text-[10px] text-[var(--ink-4)]">{item.label}</div>
                  <div className="numeric text-[13px] font-extrabold">{faDigits(item.value)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--ink-3)]">پیش‌نمایش گزارش</span>
              <span className="text-[10px] text-[var(--ink-4)]">قالب روزانه</span>
            </div>
            <div className="space-y-1.5">
              {tasks.map((task) => (
                <div key={task.title} className="flex items-start gap-2 rounded-lg border border-[var(--line)] px-2.5 py-2">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dots[task.status]}`} />
                  <div className="min-w-0">
                    <div className="truncate text-[11.5px] font-semibold">{task.title}</div>
                    <div className="numeric mt-0.5 truncate text-[10px] text-[var(--ink-4)]">{task.meta}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[var(--brand-soft)] px-2.5 py-2">
              <span className="text-[10.5px] font-bold text-[var(--brand)]">کپی · مارک‌داون · CSV · چاپ</span>
              <span className="text-[10px] text-[var(--brand)]">آماده‌ی ارسال</span>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute -bottom-4 -left-3 hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 shadow-lg sm:block">
        <div className="text-[10px] text-[var(--ink-4)]">زمان صرفه‌جویی‌شده</div>
        <div className="numeric text-[13px] font-extrabold text-[var(--ok)]">~ ۱۲ دقیقه در روز</div>
      </div>
    </div>
  );
}
