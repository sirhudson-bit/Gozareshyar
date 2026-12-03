"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListTodo,
  FileText,
  Settings,
  History,
  User,
  LogOut,
  Menu,
  X,
  Shield,
  Coffee,
  HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/types";
import { DonateButton, type DonationConfig } from "@/components/donate-button";
import { faDigits } from "@/lib/fa";

type NavItem = { href: string; label: string; icon: React.ElementType; badge?: string };

export function Sidebar({
  user,
  siteName,
  supportPhone,
  donation
}: {
  user: SessionUser;
  siteName: string;
  supportPhone: string;
  donation?: DonationConfig | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const primary: NavItem[] = [
    { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
    { href: "/app", label: "میز کار", icon: ListTodo },
    { href: "/app?tab=preview", label: "گزارش و خروجی", icon: FileText },
    { href: "/app?tab=history", label: "تاریخچه", icon: History },
    { href: "/app?tab=rules", label: "قوانین نگارش", icon: Settings }
  ];

  const account: NavItem[] = [
    { href: "/profile", label: "پروفایل و امنیت", icon: User },
    { href: "/help", label: "راهنما", icon: HelpCircle }
  ];
  if (user.role === "ADMIN") account.push({ href: "/admin", label: "پنل مدیریت", icon: Shield });

  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (query) return pathname === path && typeof window !== "undefined" && window.location.search.includes(query);
    return pathname === path;
  };

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-[var(--line)] px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand)] text-[var(--brand-ink)]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 2.8h8.2L19 7.6v13.6H6z" />
              <path d="M14.2 2.8v4.8H19" />
              <path d="M9 11.6h5.4M9 15.2h3.8" />
              <path d="m9.2 18.6 1.2 1.2 2.4-2.6" />
            </svg>
          </span>
          <span className="text-[14.5px] font-extrabold">{siteName}</span>
        </Link>
        <button
          type="button"
          className="rounded-lg p-2 text-[var(--ink-3)] hover:bg-[var(--surface-2)] lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="بستن منو"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3" aria-label="منوی اصلی">
        <div className="mb-1.5 px-2.5 text-[10.5px] font-bold uppercase tracking-wide text-[var(--ink-4)]">میز کار</div>
        <ul className="space-y-0.5">
          {primary.map((item) => (
            <li key={item.href + item.label}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors",
                  isActive(item.href) && !item.href.includes("?")
                    ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mb-1.5 mt-5 px-2.5 text-[10.5px] font-bold uppercase tracking-wide text-[var(--ink-4)]">حساب</div>
        <ul className="space-y-0.5">
          {account.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors",
                  isActive(item.href)
                    ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {donation?.enabled ? (
          <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
            <DonateButton donation={donation} className="w-full" />
            <p className="mt-2 text-[11px] leading-5 text-[var(--ink-4)]">
              گزارش‌یار رایگان است؛ حمایت تو هزینه‌ی سرور و هوش مصنوعی را نگه می‌دارد.
            </p>
          </div>
        ) : null}

        {supportPhone ? (
          <div className="mt-4 px-2.5 text-[11.5px] text-[var(--ink-4)]">
            پشتیبانی: <a className="ltr font-semibold text-[var(--ink-2)]" href={`tel:${supportPhone}`}>{faDigits(supportPhone)}</a>
          </div>
        ) : null}
      </nav>

      <div className="border-t border-[var(--line)] p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--surface-3)] text-[13px] font-extrabold text-[var(--ink-2)]">
            {user.name ? user.name.trim().slice(0, 1) : "ک"}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-bold">{user.name || "کاربر گزارش‌یار"}</div>
            <div className="ltr numeric truncate text-[11px] text-[var(--ink-4)]">{user.phone}</div>
          </div>
          {user.role === "ADMIN" ? (
            <span className="rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand)]">ادمین</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <form action={logoutAction} className="flex-1">
            <Button type="submit" variant="ghost" size="sm" className="w-full justify-start text-[var(--danger)]">
              <LogOut className="h-4 w-4" />
              خروج
            </Button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* نوار بالای موبایل */}
      <div className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface)] px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-[var(--ink-2)] hover:bg-[var(--surface-2)]"
          aria-label="باز کردن منو"
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--brand)] text-[var(--brand-ink)]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 2.8h8.2L19 7.6v13.6H6z" />
              <path d="M9 11.6h5.4M9 15.2h3.8" />
            </svg>
          </span>
          <span className="text-[13.5px] font-extrabold">{siteName}</span>
        </Link>
        <Link href="/app" className="rounded-lg bg-[var(--brand-soft)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--brand)]">
          میز کار
        </Link>
      </div>

      {/* سایدبار دسکتاپ — تا وقتی بسته است نباید در layout بماند */}
      <aside className="no-print fixed inset-y-0 right-0 z-30 hidden w-64 app-sidebar lg:block" aria-label="نوار کناری">
        {nav}
      </aside>

      {/* کشوی موبایل */}
      {open ? (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/55"
            onClick={() => setOpen(false)}
            aria-label="بستن منو"
          />
          <aside className="absolute inset-y-0 right-0 w-[17rem] max-w-[85vw] overflow-y-auto bg-[var(--surface)] shadow-2xl">
            {nav}
          </aside>
        </div>
      ) : null}
    </>
  );
}
