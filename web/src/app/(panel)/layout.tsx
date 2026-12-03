import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getSettings, publicSettings } from "@/lib/settings";
import { Sidebar } from "@/components/shell/sidebar";
import { BottomNav } from "@/components/shell/bottom-nav";
import { faDigits } from "@/lib/fa";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  const pub = publicSettings(settings);

  return (
    <div className="app-shell">
      <a
        href="#panel-content"
        className="sr-only focus:not-sr-only focus:absolute focus:right-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[var(--brand)] focus:px-3 focus:py-2 focus:text-sm focus:text-[var(--brand-ink)]"
      >
        رفتن به محتوای اصلی
      </a>

      <Sidebar user={user} siteName={settings.siteName} supportPhone={settings.supportPhone} donation={pub.donation} />

      {/* فاصله‌ی سایدبار فقط روی همین ستون است تا فوتر هم‌تراز محتوا بماند و main باریک نشود */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pr-64">
        {/* نوار پایین موبایل ~۴.۲rem + safe-area؛ بدون این فاصله آخرین کارت زیر آن گم می‌شود */}
        <main id="panel-content" className="min-w-0 flex-1 pb-[calc(4.2rem+env(safe-area-inset-bottom)+0.5rem)] lg:pb-0">
          {children}
        </main>

        <footer className="no-print hidden border-t border-[var(--line)] px-6 py-4 text-center text-[11.5px] text-[var(--ink-4)] lg:block">
          {settings.siteName} — نسخه‌ی {faDigits("2.0")} · داده‌ها روی حساب خودت ذخیره می‌شوند.
          {settings.supportPhone ? (
            <span>
              {" "}
              · پشتیبانی: <span className="ltr">{faDigits(settings.supportPhone)}</span>
            </span>
          ) : null}
          <Link href="/privacy" className="mr-2 link">
            حریم خصوصی
          </Link>
        </footer>
      </div>

      <BottomNav user={user} />
    </div>
  );
}
