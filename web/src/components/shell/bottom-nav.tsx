"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, ListTodo, FileText, Sparkles, MoreHorizontal, X, Shield, User, HelpCircle, History, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/types";

/* ناوبری پایین برای موبایل: چهار مقصد اصلی همیشه در دسترس +
   یک شیت «بیشتر» با بقیهٔ بخش‌ها. سایدبار دسکتاپ دست‌نخورده می‌ماند. */

const PRIMARY = [
  { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard, tab: "" },
  { href: "/app", label: "تسک‌ها", icon: ListTodo, tab: "tasks" },
  { href: "/app?tab=preview", label: "گزارش", icon: FileText, tab: "preview" },
  { href: "/wizard", label: "ویزارد", icon: Sparkles, tab: "" }
];

export function BottomNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = React.useState(false);
  const tab = params.get("tab") || (pathname === "/app" ? "tasks" : "");

  React.useEffect(() => setOpen(false), [pathname, params]);

  const isActive = (href: string, itemTab: string) => {
    const [path] = href.split("?");
    if (pathname !== path) return false;
    return itemTab ? tab === itemTab : true;
  };

  const more = [
    { href: "/app?tab=history", label: "تاریخچه", icon: History },
    { href: "/app?tab=rules", label: "قوانین نگارش", icon: Settings },
    { href: "/profile", label: "پروفایل و امنیت", icon: User },
    { href: "/help", label: "تور آموزشی", icon: HelpCircle },
    ...(user.role === "ADMIN"
      ? [
          { href: "/admin", label: "نمای کلی مدیریت", icon: Shield },
          { href: "/admin/users", label: "کاربران", icon: Shield },
          { href: "/admin/settings", label: "تنظیمات سامانه", icon: Shield }
        ]
      : [])
  ];

  const moreActive = more.some((item) => pathname === item.href.split("?")[0]) && !PRIMARY.some((p) => isActive(p.href, p.tab));

  return (
    <>
      {open ? (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="بستن"
            tabIndex={-1}
            className="absolute inset-0 bg-black/55"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-[var(--line)] bg-[var(--surface)] pb-[calc(env(safe-area-inset-bottom)+4.2rem)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <span className="text-[12.5px] font-extrabold">بخش‌های دیگر</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن"
                className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-1.5 p-3">
              {more.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold",
                      pathname === item.href.split("?")[0]
                        ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                        : "bg-[var(--surface-2)] text-[var(--ink-2)]"
                    )}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="ناوبری پایین"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {PRIMARY.map((item) => {
            const active = isActive(item.href, item.tab);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition-colors",
                    active ? "text-[var(--brand)]" : "text-[var(--ink-3)]"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-xl transition-colors",
                      active ? "bg-[var(--brand-soft)]" : ""
                    )}
                  >
                    <item.icon className="h-[18px] w-[18px]" />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              className={cn(
                "flex w-full flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition-colors",
                moreActive || open ? "text-[var(--brand)]" : "text-[var(--ink-3)]"
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-xl transition-colors",
                  moreActive || open ? "bg-[var(--brand-soft)]" : ""
                )}
              >
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </span>
              بیشتر
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
