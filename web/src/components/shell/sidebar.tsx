"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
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
  HelpCircle,
  Sparkles,
  Users,
  Palette,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/types";
import { DonateButton, type DonationConfig } from "@/components/donate-button";
import { faDigits } from "@/lib/fa";

type NavItem = { href: string; label: string; icon: React.ElementType; tab?: string };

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
  const searchParams = useSearchParams();
  const [open, setOpen] = React.useState(false);
  const currentTab = searchParams.get("tab") || (pathname === "/app" ? "tasks" : "");

  // با هر تغییر مسیر یا تب، کشوی موبایل بسته می‌شود
  React.useEffect(() => {
    setOpen(false);
  }, [pathname, searchParams]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const workspace: NavItem[] = [
    { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
    { href: "/app", label: "تسک‌ها", icon: ListTodo, tab: "tasks" },
    { href: "/app?tab=preview", label: "گزارش و خروجی", icon: FileText, tab: "preview" },
    { href: "/app?tab=history", label: "تاریخچه و تنظیمات", icon: History, tab: "history" },
    { href: "/app?tab=rules", label: "قوانین نگارش", icon: Settings, tab: "rules" },
    { href: "/wizard", label: "ویزارد گزارش", icon: Sparkles }
  ];

  const account: NavItem[] = [
    { href: "/profile", label: "پروفایل و امنیت", icon: User },
    { href: "/help", label: "تور آموزشی", icon: HelpCircle }
  ];

  const admin: NavItem[] =
    user.role === "ADMIN"
      ? [
          { href: "/admin", label: "نمای کلی", icon: Shield },
          { href: "/admin/users", label: "کاربران", icon: Users },
          { href: "/admin/sms", label: "پیامک و لاگ", icon: MessageSquare },
          { href: "/admin/settings", label: "تنظیمات سامانه", icon: Palette }
        ]
      : [];

  /** لینک‌های تب‌دار بر اساس query فعال می‌شوند، نه فقط pathname. */
  const isActive = (item: NavItem) => {
    const [path] = item.href.split("?");
    if (pathname !== path) return false;
    if (item.tab) return currentTab === item.tab;
    if (path === "/app") return currentTab === "tasks";
    return true;
  };

  const NavLink = ({ item }: { item: NavItem }) => {
    const active = isActive(item);
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-semibold transition-colors",
          active
            ? "bg-[var(--brand-soft)] text-[var(--brand)]"
            : "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
        )}
      >
        <span
          className={cn(
            "grid h-6 w-6 shrink-0 place-items-center rounded-lg transition-colors",
            active
              ? "bg-[color-mix(in_srgb,var(--brand)_16%,transparent)] text-[var(--brand)]"
              : "text-[var(--ink-3)] group-hover:text-[var(--ink)]"
          )}
        >
          <item.icon className="h-3.5 w-3.5" />
        </span>
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const nav = (
    <div className="flex h-full min-h-0 flex-col">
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

      <nav className="min-h-0 flex-1 overflow-y-auto p-2.5" aria-label="منوی اصلی">
        <div className="mb-1 px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-4)]">میز کار</div>
        <ul className="space-y-0.5">
          {workspace.map((item) => (
            <li key={item.href}>
              <NavLink item={item} />
            </li>
          ))}
        </ul>

        {admin.length ? (
          <>
            <div className="mb-1 mt-4 flex items-center gap-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-4)]">
              مدیریت
              <span className="rounded bg-[var(--brand-soft)] px-1 py-px text-[9px] text-[var(--brand)]">ادمین</span>
            </div>
            <ul className="space-y-0.5">
              {admin.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} />
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <div className="mb-1 mt-4 px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-4)]">حساب</div>
        <ul className="space-y-0.5">
          {account.map((item) => (
            <li key={item.href}>
              <NavLink item={item} />
            </li>
          ))}
        </ul>

        {donation?.enabled ? (
          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
            <DonateButton donation={donation} className="w-full" />
            <p className="mt-2 text-[10.5px] leading-5 text-[var(--ink-4)]">
              گزارش‌یار رایگان است؛ حمایت تو هزینه‌ی سرور و هوش مصنوعی را نگه می‌دارد.
            </p>
          </div>
        ) : null}

        {supportPhone ? (
          <div className="mt-3 px-2.5 text-[11px] text-[var(--ink-4)]">
            پشتیبانی:{" "}
            <a className="ltr font-semibold text-[var(--ink-2)]" href={`tel:${supportPhone}`}>
              {faDigits(supportPhone)}
            </a>
          </div>
        ) : null}
      </nav>

      <div className="border-t border-[var(--line)] p-2.5">
        <div className="mb-1.5 flex items-center gap-2 rounded-xl px-1.5 py-1">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-3)] text-[12px] font-extrabold text-[var(--ink-2)]">
            {user.name ? user.name.trim().slice(0, 1) : "ک"}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-bold">{user.name || "کاربر گزارش‌یار"}</div>
            <div className="ltr numeric truncate text-[10.5px] text-[var(--ink-4)]">{faDigits(user.phone)}</div>
          </div>
          {user.role === "ADMIN" ? (
            <span className="rounded-md bg-[var(--brand-soft)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--brand)]">ادمین</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <form action={logoutAction} className="flex-1">
            <Button type="submit" variant="ghost" size="sm" className="w-full justify-start text-[var(--danger)]">
              <LogOut className="h-3.5 w-3.5" />
              خروج
            </Button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface)] px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-[var(--ink-2)] hover:bg-[var(--surface-2)]"
          aria-label="باز کردن منو"
          aria-expanded={open}
          aria-controls="sidebar-drawer"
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
        <ThemeToggle />
      </div>

      <aside className="no-print fixed inset-y-0 right-0 z-30 hidden w-64 app-sidebar lg:block" aria-label="نوار کناری">
        {nav}
      </aside>

      {open ? (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/55"
            onClick={() => setOpen(false)}
            aria-label="بستن منو"
            tabIndex={-1}
          />
          <aside
            id="sidebar-drawer"
            className="absolute inset-y-0 right-0 w-[17rem] max-w-[85vw] overflow-y-auto bg-[var(--surface)] shadow-2xl"
          >
            {nav}
          </aside>
        </div>
      ) : null}
    </>
  );
}
