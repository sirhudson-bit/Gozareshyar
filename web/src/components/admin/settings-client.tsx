"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, FlaskConical, Loader2, CheckCircle2, XCircle, AlertTriangle, KeyRound, Coffee, Sparkles, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, PasswordInput, Select, Textarea } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { faDigits, datetimeFa } from "@/lib/fa";
import {
  runSmsDiagnostics,
  saveAiSettings,
  saveDonationSettings,
  saveGeneralSettings,
  saveSmsSettings,
  sendTestSms,
  type DiagnosticsStep
} from "@/app/actions/admin";

type SettingsShape = {
  siteName: string;
  siteTagline: string;
  supportPhone: string;
  smsEnabled: boolean;
  smsTransport: "console" | "rest" | "asmx";
  smsUsername: string;
  smsFrom: string;
  smsBaseUrl: string;
  smsBodyId: string;
  smsDevMode: boolean;
  passwordConfigured: boolean;
  aiEnabled: boolean;
  aiUrl: string;
  aiModel: string;
  aiTrialDays: number;
  aiKeyConfigured: boolean;
  donationEnabled: boolean;
  donationTitle: string;
  donationText: string;
  donationUrl: string;
  donationCardNumber: string;
  donationCardHolder: string;
  donationQuickAmounts: string;
  otpTtlSeconds: number;
  broadcastEnabled: boolean;
};

export function SettingsClient({
  settings,
  recentSms
}: {
  settings: SettingsShape;
  recentSms: { id: string; phone: string; kind: string; status: string; transport: string; error: string; createdAt: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [steps, setSteps] = React.useState<DiagnosticsStep[] | null>(null);
  const [testPhone, setTestPhone] = React.useState(settings.supportPhone || "");

  async function submit(key: string, action: (formData: FormData) => Promise<{ ok: boolean; message?: string }>, formData: FormData) {
    setBusy(key);
    try {
      const result = await action(formData);
      if (result.ok) toast.success(result.message || "ذخیره شد.");
      else toast.error(result.message || "ذخیره نشد.");
      if (result.ok) router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <Tabs defaultValue="sms">
      <TabsList className="mb-4 w-full justify-start overflow-x-auto sm:w-auto">
        <TabsTrigger value="general">عمومی</TabsTrigger>
        <TabsTrigger value="sms">پیامک</TabsTrigger>
        <TabsTrigger value="ai">هوش مصنوعی</TabsTrigger>
        <TabsTrigger value="donation">حمایت مالی</TabsTrigger>
      </TabsList>

      {/* ------------------------------- عمومی ------------------------------- */}
      <TabsContent value="general">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("general", saveGeneralSettings, new FormData(event.currentTarget));
          }}
          className="card space-y-3 p-4"
        >
          <h2 className="text-[13.5px] font-extrabold">هویت و پشتیبانی</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="siteName">نام سامانه</Label>
              <Input id="siteName" name="siteName" defaultValue={settings.siteName} />
            </div>
            <div>
              <Label htmlFor="supportPhone">شماره‌ی پشتیبانی</Label>
              <Input id="supportPhone" name="supportPhone" dir="ltr" className="numeric text-left" defaultValue={settings.supportPhone} />
            </div>
          </div>
          <div>
            <Label htmlFor="siteTagline">شعار</Label>
            <Input id="siteTagline" name="siteTagline" defaultValue={settings.siteTagline} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="otpTtlSeconds">اعتبار کد ورود (ثانیه)</Label>
              <Input id="otpTtlSeconds" name="otpTtlSeconds" inputMode="numeric" className="numeric" defaultValue={settings.otpTtlSeconds} />
              <FieldHint>بین ۶۰ تا ۶۰۰ ثانیه. پیش‌فرض ۱۲۰.</FieldHint>
            </div>
            <label className="flex items-end gap-2 pb-2 text-[12.5px]">
              <input type="checkbox" name="broadcastEnabled" defaultChecked={settings.broadcastEnabled} className="h-4 w-4 accent-[var(--brand)]" />
              ارسال پیام همگانی فعال باشد
            </label>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" disabled={busy === "general"}>
              {busy === "general" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              ذخیره
            </Button>
          </div>
        </form>
      </TabsContent>

      {/* ------------------------------- پیامک ------------------------------- */}
      <TabsContent value="sms">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("sms", saveSmsSettings, new FormData(event.currentTarget));
          }}
          className="card space-y-3 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-extrabold">اتصال ملی‌پیامک</h2>
            <div className="flex items-center gap-2">
              {settings.smsEnabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="warn">خاموش</Badge>}
              {settings.passwordConfigured ? <Badge tone="brand">رمز ذخیره شده</Badge> : <Badge>رمز تنظیم نشده</Badge>}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="smsTransport">نوع اتصال</Label>
              <Select id="smsTransport" name="smsTransport" defaultValue={settings.smsTransport}>
                <option value="asmx">ASMX — Send.asmx/SendOtp (نام کاربری + رمز)</option>
                <option value="rest">REST قدیمی — /api/SendSMS (نام کاربری + ApiKey)</option>
                <option value="console">Console REST — کلید API در مسیر</option>
              </Select>
              <FieldHint>حساب پنل برای یکی از این خانواده‌ها ساخته می‌شود؛ دفترچه‌ی پنل خودت را ببین.</FieldHint>
            </div>
            <div>
              <Label htmlFor="smsBaseUrl">نشانی پایه</Label>
              <Input id="smsBaseUrl" name="smsBaseUrl" dir="ltr" className="text-left text-[12px]" defaultValue={settings.smsBaseUrl} />
              <FieldHint>عملیات (SendOtp/SendSMS) به‌درستی جایگزین می‌شود؛ مسیر تکراری ساخته نمی‌شود.</FieldHint>
            </div>
            <div>
              <Label htmlFor="smsUsername">نام کاربری پنل</Label>
              <Input id="smsUsername" name="smsUsername" dir="ltr" className="text-left" defaultValue={settings.smsUsername} />
            </div>
            <div>
              <Label htmlFor="smsPassword">رمز / ApiKey</Label>
              <PasswordInput id="smsPassword" name="smsPassword" placeholder={settings.passwordConfigured ? "ذخیره شده — برای تغییر بنویس" : ""} />
              <FieldHint>در فرم بازخوانی نمی‌شود؛ خالی گذاشتن یعنی «ماندن مقدار قبلی».</FieldHint>
            </div>
            <div>
              <Label htmlFor="smsFrom">خط فرستنده</Label>
              <Input id="smsFrom" name="smsFrom" dir="ltr" className="text-left numeric" defaultValue={settings.smsFrom} />
            </div>
            <div>
              <Label htmlFor="smsBodyId">شناسه‌ی الگو (اختیاری)</Label>
              <Input id="smsBodyId" name="smsBodyId" dir="ltr" className="text-left numeric" defaultValue={settings.smsBodyId} />
              <FieldHint>اگر پر باشد، فقط مقدار کد به الگو فرستاده می‌شود و متن پیام در پنل است.</FieldHint>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[var(--surface-2)] px-3 py-2.5">
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" name="smsEnabled" defaultChecked={settings.smsEnabled} className="h-4 w-4 accent-[var(--brand)]" />
              سرویس پیامک فعال باشد
            </label>
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" name="smsDevMode" defaultChecked={settings.smsDevMode} className="h-4 w-4 accent-[var(--brand)]" />
              حالت توسعه (بدون ارسال واقعی)
            </label>
          </div>
          <p className="flex items-start gap-1.5 text-[11.5px] leading-5 text-[var(--ink-3)]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
            حالت توسعه فقط برای آزمون است: کد به جای پیامک، در لاگ تحویل ثبت می‌شود. در سرور اصلی روشنش نکن.
          </p>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy === "diag"}
              onClick={async () => {
                setBusy("diag");
                try {
                  const result = await runSmsDiagnostics();
                  if (!result.ok) {
                    toast.error(result.message || "تست انجام نشد.");
                    return;
                  }
                  setSteps(result.data?.steps || []);
                } finally {
                  setBusy(null);
                }
              }}
            >
              {busy === "diag" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="h-3.5 w-3.5" />}
              تست اتصال
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={busy === "sms"}>
              {busy === "sms" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              ذخیره‌ی تنظیمات پیامک
            </Button>
          </div>
        </form>

        {steps ? (
          <div className="card mt-3 p-4">
            <h3 className="mb-2 text-[13px] font-extrabold">نتیجه‌ی تست اتصال</h3>
            <ul className="space-y-1">
              {steps.map((step) => (
                <li key={step.key} className="flex items-start gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[12px]">
                  {step.ok === true ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ok)]" />
                  ) : step.ok === false ? (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--danger)]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
                  )}
                  <span className="w-24 shrink-0 font-semibold">{step.label}</span>
                  <span className="ltr min-w-0 break-all text-[11.5px] text-[var(--ink-3)]">{step.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("test", async (formData) => sendTestSms(formData), new FormData(event.currentTarget));
          }}
          className="card mt-3 flex flex-wrap items-end gap-2 p-4"
        >
          <div className="min-w-[180px] flex-1">
            <Label htmlFor="testPhone">ارسال پیام آزمایشی به</Label>
            <Input id="testPhone" name="phone" dir="ltr" className="numeric text-left" value={testPhone} onChange={(event) => setTestPhone(event.target.value)} placeholder="09123456789" />
          </div>
          <Button type="submit" variant="soft" size="sm" disabled={busy === "test"}>
            {busy === "test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5" />}
            ارسال آزمایشی
          </Button>
        </form>

        <div className="card mt-3 p-4">
          <h3 className="mb-2 text-[13px] font-extrabold">آخرین ارسال‌ها</h3>
          {recentSms.length ? (
            <ul className="space-y-1">
              {recentSms.map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11.5px]">
                  <span className="ltr numeric font-semibold">{faDigits(log.phone)}</span>
                  <span className="flex items-center gap-1.5">
                    <Badge tone={log.status === "sent" || log.status === "dev" ? "ok" : log.status === "failed" ? "danger" : "warn"}>{log.status}</Badge>
                    <span className="text-[10.5px] text-[var(--ink-4)]">{log.kind} · {log.transport || "—"}</span>
                  </span>
                  <span className="text-[10.5px] text-[var(--ink-4)]">{datetimeFa(log.createdAt)}</span>
                  {log.error ? <span className="w-full text-[10.5px] text-[var(--danger)]">{log.error}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[11.5px] text-[var(--ink-4)]">ارسالی ثبت نشده است.</p>
          )}
          <FieldHint>کد تأیید در لاگ ذخیره نمی‌شود؛ فقط وضعیت تحویل.</FieldHint>
        </div>
      </TabsContent>

      {/* ---------------------------- هوش مصنوعی ---------------------------- */}
      <TabsContent value="ai">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("ai", saveAiSettings, new FormData(event.currentTarget));
          }}
          className="card space-y-3 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-extrabold">سرویس بازنویسی هوشمند</h2>
            <div className="flex items-center gap-2">
              {settings.aiEnabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="warn">خاموش</Badge>}
              {settings.aiKeyConfigured ? <Badge tone="brand">کلید ذخیره شده</Badge> : <Badge>کلید تنظیم نشده</Badge>}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="aiUrl">نشانی سرویس</Label>
              <Input id="aiUrl" name="aiUrl" dir="ltr" className="text-left text-[12px]" defaultValue={settings.aiUrl} />
              <FieldHint>سازگار با چت‌کامپلیشن؛ خروجی JSON لازم است.</FieldHint>
            </div>
            <div>
              <Label htmlFor="aiModel">نام مدل</Label>
              <Input id="aiModel" name="aiModel" dir="ltr" className="text-left text-[12px]" defaultValue={settings.aiModel} />
            </div>
            <div>
              <Label htmlFor="aiKey">کلید دسترسی</Label>
              <PasswordInput id="aiKey" name="aiKey" placeholder={settings.aiKeyConfigured ? "ذخیره شده — برای تغییر بنویس" : ""} />
              <FieldHint>رمزنگاری‌شده نگه داشته می‌شود و هرگز به مرورگر نمی‌رود.</FieldHint>
            </div>
            <div>
              <Label htmlFor="aiTrialDays">روز آزمایشی برای کاربر تازه</Label>
              <Input id="aiTrialDays" name="aiTrialDays" inputMode="numeric" className="numeric" defaultValue={settings.aiTrialDays} />
              <FieldHint>پیش‌فرض ۳ روز. برای همه‌ی کاربران تازه اعمال می‌شود.</FieldHint>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" name="aiEnabled" defaultChecked={settings.aiEnabled} className="h-4 w-4 accent-[var(--brand)]" />
            امکان بازنویسی هوشمند فعال باشد
          </label>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" disabled={busy === "ai"}>
              {busy === "ai" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              ذخیره
            </Button>
          </div>
        </form>
      </TabsContent>

      {/* ----------------------------- حمایت مالی ---------------------------- */}
      <TabsContent value="donation">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit("donation", saveDonationSettings, new FormData(event.currentTarget));
          }}
          className="card space-y-3 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-extrabold">دکمه‌ی «برای من قهوه بخر»</h2>
            {settings.donationEnabled ? <Badge tone="ok">نمایش داده می‌شود</Badge> : <Badge tone="warn">پنهان</Badge>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="donationTitle">عنوان دکمه</Label>
              <Input id="donationTitle" name="donationTitle" defaultValue={settings.donationTitle} maxLength={60} />
            </div>
            <div>
              <Label htmlFor="donationCardHolder">نام صاحب کارت</Label>
              <Input id="donationCardHolder" name="donationCardHolder" defaultValue={settings.donationCardHolder} />
            </div>
          </div>
          <div>
            <Label htmlFor="donationText">متن توضیح</Label>
            <Textarea id="donationText" name="donationText" defaultValue={settings.donationText} maxLength={400} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="donationCardNumber">شماره‌ی کارت</Label>
              <Input id="donationCardNumber" name="donationCardNumber" dir="ltr" className="numeric text-left" defaultValue={settings.donationCardNumber} placeholder="6037991234567890" />
              <FieldHint>فقط رقم؛ برای نمایش به گروه‌های چهاررقمی تقسیم می‌شود.</FieldHint>
            </div>
            <div>
              <Label htmlFor="donationUrl">نشانی حمایت آنلاین (اختیاری)</Label>
              <Input id="donationUrl" name="donationUrl" dir="ltr" className="text-left text-[12px]" defaultValue={settings.donationUrl} placeholder="https://..." />
            </div>
          </div>
          <div>
            <Label htmlFor="donationQuickAmounts">مبلغ‌های پیشنهادی (تومان، با کاما)</Label>
            <Input id="donationQuickAmounts" name="donationQuickAmounts" dir="ltr" className="numeric text-left" defaultValue={settings.donationQuickAmounts} />
          </div>
          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" name="donationEnabled" defaultChecked={settings.donationEnabled} className="h-4 w-4 accent-[var(--brand)]" />
            دکمه‌ی حمایت در سایت و پنل نمایش داده شود
          </label>

          <div className="rounded-xl bg-[var(--surface-2)] p-3">
            <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold">
              <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
              پیش‌نمایش دکمه
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--accent)]/40 bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-4 py-2 text-[13px] font-bold text-[var(--accent)]">
              <Coffee className="h-4 w-4" />
              {settings.donationTitle || "برای من قهوه بخر"}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" disabled={busy === "donation"}>
              {busy === "donation" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
              ذخیره
            </Button>
          </div>
        </form>
      </TabsContent>
    </Tabs>
  );
}
