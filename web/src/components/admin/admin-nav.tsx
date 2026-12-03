"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, MessageSquare, Settings, Coffee, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "نمای کلی", icon: LayoutDashboard },
  { href: "/admin/users", label: "کاربران", icon: Users },
  { href: "/admin/sms", label: "پیامک و لاگ", icon: MessageSquare },
  { href: "/admin/settings", label: "تنظیمات", icon: Settings },
  { href: "/admin/donations", label: "حمایت‌ها", icon: Coffee },
  { href: "/admin/audit", label: "رویدادها", icon: ClipboardList }
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1" aria-label="بخش‌های مدیریت">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
              active ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--ink-3)] hover:text-[var(--ink)]"
            )}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
