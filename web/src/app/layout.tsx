import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
