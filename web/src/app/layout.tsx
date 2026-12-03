import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: {
    default: "گزارش‌یار — تسک‌ها را بریز، گزارش تمیز تحویل بگیر",
    template: "%s | گزارش‌یار"
  },
  description:
    "گزارش‌یار تسک‌های پراکنده‌ی روزانه را به یک گزارش فارسی، راست‌چین و آماده‌ی ارسال تبدیل می‌کند؛ با قوانین نگارش، قالب‌های آماده و خروجی متن، مارک‌داون و اکسل.",
  applicationName: "گزارش‌یار",
  openGraph: {
    title: "گزارش‌یار — گزارش روزانه در چند دقیقه",
    description: "تسک‌ها را بریز، گزارش تمیز تحویل بگیر.",
    locale: "fa_IR",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d1512" },
    { media: "(prefers-color-scheme: light)", color: "#f1f4ef" }
  ],
  width: "device-width",
  initialScale: 1
};

const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )gy_theme=([^;]+)/);var t=m?decodeURIComponent(m[1]):null;if(!t){try{t=localStorage.getItem('gy_theme')}catch(e){}}document.documentElement.setAttribute('data-theme', t==='light'?'light':'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

/** فونت بارگذاری‌شده از پنل مدیریت؛ در صورت وجود، از Vazirmatn هم جلوتر می‌نشیند. */
async function customFont() {
  const settings = await getSettings();
  if (!settings.brandFontAssetKey) return null;
  const family = (settings.brandFontName || "BrandFont").replace(/["'<>]/g, "").slice(0, 60) || "BrandFont";
  return {
    family,
    css: [
      `@font-face{font-family:"${family}";src:url("/api/font") format("woff2"),url("/api/font") format("woff"),url("/api/font") format("truetype");font-weight:100 900;font-style:normal;font-display:swap;}`,
      `:root{--font-sans:"${family}", "Vazirmatn Variable", "Vazirmatn", "Segoe UI", Tahoma, sans-serif;}`
    ].join("\n")
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const font = await customFont();
  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {font ? <style dangerouslySetInnerHTML={{ __html: font.css }} /> : null}
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
