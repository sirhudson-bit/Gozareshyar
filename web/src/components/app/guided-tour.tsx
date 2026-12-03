"use client";

import * as React from "react";
import Link from "next/link";
import {
  X,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  ListTodo,
  FileText,
  Settings,
  Shield,
  MessageSquare,
  Type,
  Coffee,
  HelpCircle,
  Play,
  RotateCcw,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { faDigits } from "@/lib/fa";
import { cn } from "@/lib/utils";

/* ───────────────── تور آموزشی تعاملی ─────────────────
   هر قدم یک «آزمایش واقعی» دارد: یا به صفحهٔ مربوطه می‌رود،
   یا همان‌جا یک تمرین کوتاه انجام می‌دهد و تیک می‌خورد.
   پیشرفت در localStorage نگه داشته می‌شود.
──────────────────────────────────────────────────────── */

export type TourStep = {
  id: string;
  title: string;
  body: string;
  href?: string;
  cta?: string;
  minutes: number;
  icon: keyof typeof ICONS;
  isAdmin?: boolean;
  task?: { kind: "type" | "click"; prompt: string; hint?: string };
};

const ICONS = {
  sparkles: Sparkles,
  tasks: ListTodo,
  report: FileText,
  rules: Settings,
  ai: MessageSquare,
  profile: Shield,
  admin: Shield,
  font: Type,
  donate: Coffee,
  help: HelpCircle
};

const STEPS: TourStep[] = [
  {
    id: "start",
    title: "با یک گزارش واقعی شروع کن",
    body: "ویزارد چهار مرحله‌ای از تو مشخصات می‌گیرد، تسک‌ها را می‌چیند و گزارش را می‌سازد. سه دقیقه بیشتر طول نمی‌کشد.",
    href: "/wizard",
    cta: "باز کردن ویزارد",
    minutes: 3,
    icon: "sparkles"
  },
  {
    id: "tasks",
    title: "ورودی سریع: هر خط یک تسک",
    body: "در میز کار، خط‌ها را کپی کن: «عنوان — وضعیت — ۳ ساعت — ۶۰٪ — پروژه: نام». گزارش‌یار خودش وضعیت و ساعت را جدا می‌کند.",
    href: "/app?tab=tasks",
    cta: "رفتن به تسک‌ها",
    minutes: 2,
    icon: "tasks",
    task: {
      kind: "type",
      prompt: "این خط را در کادر ورودی سریع بنویس:",
      hint: "تست پنل پیامک — انجام شد — ۲ ساعت"
    }
  },
  {
    id: "preview",
    title: "گزارش و خروجی",
    body: "در تب «گزارش و خروجی» متن نهایی، مارک‌داون و اکسل را با یک کلیک می‌گیری. می‌توانی قالب را بین روزانه، خلاصه و اداری عوض کنی.",
    href: "/app?tab=preview",
    cta: "دیدن گزارش",
    minutes: 2,
    icon: "report"
  },
  {
    id: "rules",
    title: "قوانین نگارش",
    body: "قوانین زبانی و ساختاری را روشن/خاموش کن تا خروجی با لحن سازمان تو هم‌خوان شود؛ بدون دستکاری دستی متن.",
    href: "/app?tab=rules",
    cta: "تنظیم قوانین",
    minutes: 2,
    icon: "rules"
  },
  {
    id: "ai",
    title: "بازنویسی هوشمند (پولی)",
    body: "سه روز اول از شروع حساب رایگان است. بعد از آن، اگر گزارش را با هوش مصنوعی صیقل بدهی، نیاز به اعتبار داری؛ بقیهٔ امکانات رایگان می‌ماند.",
    href: "/app?tab=preview",
    cta: "دیدن کارت هوش مصنوعی",
    minutes: 2,
    icon: "ai"
  },
  {
    id: "profile",
    title: "پروفایل و امنیت",
    body: "ورود با کد پیامکی است؛ اگر بخواهی رمز بگذاری، از همین‌جا. بازیابی رمز هم با همان کد پیامکی انجام می‌شود.",
    href: "/profile",
    cta: "باز کردن پروفایل",
    minutes: 1,
    icon: "profile"
  },
  {
    id: "donate",
    title: "حمایت مالی",
    body: "دکمهٔ «برای من قهوه بخر» فقط برای نگهداری سرور و هزینهٔ هوش مصنوعی است؛ هیچ امکاناتی را قفل نمی‌کند.",
    minutes: 1,
    icon: "donate"
  },
  {
    id: "admin",
    title: "پنل مدیریت (فقط ادمین)",
    body: "کاربران، پیامک، تنظیمات هوش مصنوعی و فونت سامانه از پنل مدیریت کنترل می‌شود. اگر ادمین نیستی این قدم را رد کن.",
    href: "/admin",
    cta: "باز کردن پنل مدیریت",
    minutes: 3,
    icon: "admin",
    isAdmin: true
  }
];

const STORAGE_KEY = "gy_tour_done_v1";

export function GuidedTour({ isAdmin, completed: initialCompleted }: { isAdmin: boolean; completed?: string[] }) {
  const steps = React.useMemo(() => STEPS.filter((step) => !step.isAdmin || isAdmin), [isAdmin]);
  const [done, setDone] = React.useState<string[]>(initialCompleted || []);
  const [active, setActive] = React.useState(0);
  const [typed, setTyped] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { done?: string[] };
        if (Array.isArray(parsed.done)) setDone(parsed.done);
      }
    } catch {
      /* بی‌اهمیت */
    }
  }, []);

  function persist(next: string[]) {
    setDone(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: next }));
    } catch {
      /* بی‌اهمیت */
    }
  }

  function markStep(id: string) {
    if (done.includes(id)) return;
    persist([...done, id]);
    setChecked(true);
    window.setTimeout(() => setChecked(false), 1400);
  }

  const step = steps[Math.min(active, steps.length - 1)];
  const progress = Math.round((done.filter((id) => steps.some((entry) => entry.id === id)).length / steps.length) * 100);
  const Icon = ICONS[step.icon] || Sparkles;

  const exerciseOk = React.useMemo(() => {
    if (!step.task) return true;
    if (step.task.kind === "type") return typed.trim().length > 8;
    return false;
  }, [step, typed]);

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* فهرست قدم‌ها */}
      <aside className="order-2 lg:order-1">
        <div className="card p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-extrabold">قدم‌های تور</span>
            <span className="numeric text-[11px] text-[var(--ink-3)]">{faDigits(progress)}٪</span>
          </div>
          <div className="mb-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
            <div className="h-full rounded-full bg-[var(--brand)] transition-[width]" style={{ width: `${progress}%` }} />
          </div>

          <ol className="space-y-1">
            {steps.map((entry, index) => {
              const StepIcon = ICONS[entry.icon] || Sparkles;
              const finished = done.includes(entry.id);
              const isActive = index === active;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActive(index);
                      setTyped("");
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-right text-[11.5px] transition-colors",
                      isActive ? "bg-[var(--brand-soft)] text-[var(--brand)]" : "hover:bg-[var(--surface-2)]"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9.5px] font-bold",
                        finished
                          ? "bg-[color-mix(in_srgb,var(--ok)_20%,transparent)] text-[var(--ok)]"
                          : isActive
                            ? "bg-[var(--brand)] text-[var(--brand-ink)]"
                            : "bg-[var(--surface-3)] text-[var(--ink-4)]"
                      )}
                    >
                      {finished ? <Check className="h-3 w-3" /> : faDigits(index + 1)}
                    </span>
                    <StepIcon className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span className="flex-1 truncate font-semibold">{entry.title}</span>
                    <span className="numeric text-[9.5px] text-[var(--ink-4)]">{faDigits(entry.minutes)}′</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {done.length ? (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full justify-center text-[var(--ink-4)]"
              onClick={() => {
                persist([]);
                setActive(0);
                setTyped("");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              شروع دوبارهٔ تور
            </Button>
          ) : null}
        </div>
      </aside>

      {/* کارت قدم فعال */}
      <section className="order-1 space-y-3 lg:order-2">
        <div className="card overflow-hidden">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface-2)] px-4 py-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--brand)] text-[var(--brand-ink)]">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--ink-4)]">
                  <MapPin className="h-3 w-3" />
                  قدم {faDigits(active + 1)} از {faDigits(steps.length)} · {faDigits(step.minutes)} دقیقه
                </div>
                <h2 className="mt-0.5 text-[15px] font-extrabold leading-6">{step.title}</h2>
              </div>
            </div>
            {done.includes(step.id) ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ok)_16%,transparent)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--ok)]">
                <Check className="h-3 w-3" />
                انجام شد
              </span>
            ) : null}
          </div>

          <div className="space-y-3 p-4">
            <p className="text-[12.5px] leading-7 text-[var(--ink-2)]">{step.body}</p>

            {/* تمرین عملی */}
            {step.task ? (
              <div className="rounded-xl border border-dashed border-[var(--brand)]/50 bg-[var(--brand-soft)]/40 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-bold">
                  <Play className="h-3.5 w-3.5 text-[var(--brand)]" />
                  تمرین کوتاه
                </div>
                <p className="mb-2 text-[11.5px] leading-6 text-[var(--ink-2)]">{step.task.prompt}</p>
                <input
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  placeholder={step.task.hint || ""}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] focus:border-[var(--brand)] focus:outline-none"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className={cn("text-[10.5px]", exerciseOk ? "text-[var(--ok)]" : "text-[var(--ink-4)]")}>
                    {exerciseOk ? "آفرین! الگو را درست نوشتی." : "کافی است یک خط با عنوان و خط تیره بنویسی."}
                  </span>
                  <Button size="sm" variant="soft" disabled={!exerciseOk} onClick={() => markStep(step.id)}>
                    <Check className="h-3.5 w-3.5" />
                    تمرین را انجام دادم
                  </Button>
                </div>
              </div>
            ) : null}

            {/* اقدام‌ها */}
            <div className="flex flex-wrap items-center gap-2">
              {step.href ? (
                <Link
                  href={step.href}
                  onClick={() => markStep(step.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-[12.5px] font-bold text-[var(--brand-ink)]"
                >
                  {step.cta || "باز کردن"}
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              ) : null}

              {!step.task ? (
                <Button size="sm" variant={done.includes(step.id) ? "ghost" : "secondary"} onClick={() => markStep(step.id)}>
                  <Check className="h-3.5 w-3.5" />
                  {done.includes(step.id) ? "قبلاً انجام شد" : "انجام دادم"}
                </Button>
              ) : null}

              <div className="flex-1" />

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="قدم قبل"
                  disabled={active === 0}
                  onClick={() => {
                    setActive((index) => Math.max(0, index - 1));
                    setTyped("");
                  }}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="قدم بعد"
                  disabled={active >= steps.length - 1}
                  onClick={() => {
                    setActive((index) => Math.min(steps.length - 1, index + 1));
                    setTyped("");
                  }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {checked ? (
          <div className="flex items-center gap-1.5 rounded-xl bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] px-3 py-2 text-[11.5px] text-[var(--ok)]">
            <Check className="h-3.5 w-3.5" />
            ثبت شد — پیشرفتت ذخیره می‌شود.
          </div>
        ) : null}

        {progress === 100 ? (
          <div className="card flex items-center gap-2.5 border-[var(--ok)]/40 p-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--ok)_18%,transparent)] text-[var(--ok)]">
              <Check className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-extrabold">تور را کامل کردی</div>
              <p className="text-[11.5px] text-[var(--ink-3)]">حالا می‌توانی هر روز فقط با ورودی سریع، گزارش بگیری.</p>
            </div>
            <Link href="/app" className="shrink-0 rounded-xl bg-[var(--brand)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--brand-ink)]">
              میز کار
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
