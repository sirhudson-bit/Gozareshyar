"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Save,
  Loader2,
  KeyRound,
  Coffee,
  Sparkles,
  MessageSquare,
  Type,
  Upload,
  Trash2,
  Wand2,
  ShieldCheck,
  Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, PasswordInput, Select, Textarea } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  Card,
  ModelPicker,
  ProbeList,
  SectionHeader,
  Segmented,
  StatusPill
} from "@/components/ui/panel-kit";
import { AI_PROVIDERS, GAPGPT_MODELS } from "@/lib/ai/providers";
import { faDigits, datetimeFa } from "@/lib/fa";
import {
  listAiModels,
  runSmsDiagnostics,
  saveAiSettings,
  saveDonationSettings,
  saveGeneralSettings,
  saveSmsSettings,
  sendTestSms,
  testAiConnection,
  type DiagnosticsStep
} from "@/app/actions/admin";
import { removeBrandFont, uploadBrandFont } from "@/app/actions/font";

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
  aiProvider: string;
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
  brandFontName: string;
};

export function SettingsClient({
  settings,
  recentSms,
  stats
}: {
  settings: SettingsShape;
  recentSms: { id: string; phone: string; kind: string; status: string; transport: string; error: string; createdAt: string }[];
  stats: { smsCount: number; smsFail: number; aiTests: number };
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  // پیامک
  const [smsSteps, setSmsSteps] = React.useState<DiagnosticsStep[] | null>(null);
  const [testPhone, setTestPhone] = React.useState(settings.supportPhone || "");
  const smsFormRef = React.useRef<HTMLFormElement>(null);

  // هوش مصنوعی
  const aiFormRef = React.useRef<HTMLFormElement>(null);
  const [provider, setProvider] = React.useState(settings.aiProvider || "gapgpt");
  const [aiUrl, setAiUrl] = React.useState(settings.aiUrl);
  const [aiModel, setAiModel] = React.useState(settings.aiModel);
  const [aiSteps, setAiSteps] = React.useState<{ key: string; label: string; ok: boolean | null; detail: string }[] | null>(null);
  const [liveModels, setLiveModels] = React.useState<string[] | null>(null);

  // فونت
  const fontInputRef = React.useRef<HTMLInputElement>(null);
  const [fontName, setFontName] = React.useState(settings.brandFontName);

  async function submit(
    key: string,
    action: (formData: FormData) => Promise<{ ok: boolean; message?: string }>,
    formData: FormData,
    onDone?: () => void
  ) {
    setBusy(key);
    try {
      const result = await action(formData);
      if (result.ok) {
        toast.success(result.message || "ذخیره شد.");
        onDone?.();
        router.refresh();
      } else {
        toast.error(result.message || "ذخیره نشد.");
      }
    } finally {
      setBusy(null);
    }
  }

  function openProvider(id: string) {
    setProvider(id);
    const found = AI_PROVIDERS.find((entry) => entry.id === id);
    if (found?.baseUrl) setAiUrl(found.baseUrl);
  }

  return (
    <div className="space-y-4">
      {/* نوار وضعیت */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Card padded={false} className="flex items-center justify-between px-3.5 py-2.5">
          <div>
            <div className="text-[11px] text-[var(--ink-3)]">سرویس پیامک</div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <StatusPill ok={settings.smsEnabled && settings.passwordConfigured && Boolean(settings.smsUsername)} okLabel="آماده" failLabel="ناقص" />
              <span className="numeric text-[10.5px] text-[var(--ink-4)]">{faDigits(stats.smsCount)} ارسال · {faDigits(stats.smsFail)} خطا</span>
            </div>
          </div>
          <MessageSquare className="h-4 w-4 text-[var(--ink-4)]" />
        </Card>
        <Card padded={false} className="flex items-center justify-between px-3.5 py-2.5">
          <div>
            <div className="text-[11px] text-[var(--ink-3)]">هوش مصنوعی</div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <StatusPill ok={settings.aiEnabled && settings.aiKeyConfigured} okLabel="آماده" failLabel="ناقص" />
              <span className="ltr truncate text-[10.5px] text-[var(--ink-4)]" dir="ltr">
                {settings.aiModel || "—"}
              </span>
            </div>
          </div>
          <Sparkles className="h-4 w-4 text-[var(--ink-4)]" />
        </Card>
        <Card padded={false} className="flex items-center justify-between px-3.5 py-2.5">
          <div>
            <div className="text-[11px] text-[var(--ink-3)]">فونت سامانه</div>
            <div className="mt-0.5 text-[11.5px] font-semibold">
              {settings.brandFontName ? settings.brandFontName : "فونت پیش‌فرض (وزیرمتن)"}
            </div>
          </div>
          <Type className="h-4 w-4 text-[var(--ink-4)]" />
        </Card>
      </div>

      <Tabs defaultValue="sms">
        <TabsList className="mb-4 w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="sms">پیامک</TabsTrigger>
          <TabsTrigger value="ai">هوش مصنوعی</TabsTrigger>
          <TabsTrigger value="brand">ظاهر و فونت</TabsTrigger>
          <TabsTrigger value="donation">حمایت مالی</TabsTrigger>
          <TabsTrigger value="general">عمومی</TabsTrigger>
        </TabsList>

        {/* ───────────────────────────── پیامک ───────────────────────────── */}
        <TabsContent value="sms" className="space-y-3">
          <Card>
            <SectionHeader
              icon={MessageSquare}
              title="اتصال پنل پیامک (ملی‌پیامک)"
              description="خانوادهٔ اتصال را انتخاب کن؛ بقیهٔ فیلدها بر همان اساس ساخته می‌شوند."
              action={
                <div className="flex items-center gap-1.5">
                  {settings.smsEnabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="warn">خاموش</Badge>}
                  {settings.passwordConfigured ? <Badge tone="brand">رمز ذخیره شده</Badge> : <Badge>رمز تنظیم نشده</Badge>}
                </div>
              }
            />

            <form
              ref={smsFormRef}
              onSubmit={(event) => {
                event.preventDefault();
                void submit("sms", saveSmsSettings, new FormData(event.currentTarget));
              }}
              className="space-y-3"
            >
              <div>
                <Label htmlFor="smsTransport">نوع اتصال</Label>
                <Select id="smsTransport" name="smsTransport" defaultValue={settings.smsTransport}>
                  <option value="asmx">ASMX — Send.asmx/SendOtp (نام کاربری + رمز، پاسخ XML)</option>
                  <option value="rest">REST قدیمی — /api/SendSMS (نام کاربری + ApiKey، پاسخ JSON)</option>
                  <option value="console">Console REST — کلید API در مسیر</option>
                </Select>
                <FieldHint>حساب پنل برای یکی از این خانواده‌ها صادر می‌شود؛ دفترچهٔ پنل خودت را ببین.</FieldHint>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="smsUsername">نام کاربری پنل</Label>
                  <Input id="smsUsername" name="smsUsername" dir="ltr" className="text-left" defaultValue={settings.smsUsername} autoComplete="off" />
                </div>
                <div>
                  <Label htmlFor="smsPassword">رمز / ApiKey</Label>
                  <PasswordInput
                    id="smsPassword"
                    name="smsPassword"
                    placeholder={settings.passwordConfigured ? "ذخیره شده — برای تغییر بنویس" : ""}
                    autoComplete="new-password"
                  />
                  <FieldHint>در فرم بازخوانی نمی‌شود؛ خالی یعنی «ماندن مقدار قبلی».</FieldHint>
                </div>
                <div>
                  <Label htmlFor="smsFrom">خط فرستنده</Label>
                  <Input id="smsFrom" name="smsFrom" dir="ltr" className="text-left numeric" defaultValue={settings.smsFrom} />
                </div>
                <div>
                  <Label htmlFor="smsBodyId">شناسهٔ الگو (اختیاری)</Label>
                  <Input id="smsBodyId" name="smsBodyId" dir="ltr" className="text-left numeric" defaultValue={settings.smsBodyId} />
                </div>
              </div>

              <Accordion title="نشانی پایهٔ وب‌سرویس" description="فقط اگر پنل شما میزبان اختصاصی دارد">
                <Input id="smsBaseUrl" name="smsBaseUrl" dir="ltr" className="text-left text-[12px]" defaultValue={settings.smsBaseUrl} />
                <FieldHint>عملیات (SendOtp/SendSMS) درست جایگزین می‌شود؛ مسیر تکراری ساخته نمی‌شود.</FieldHint>
              </Accordion>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-[12px]">
                  <input type="checkbox" name="smsEnabled" defaultChecked={settings.smsEnabled} className="mt-0.5 h-4 w-4 accent-[var(--brand)]" />
                  <span>
                    <b className="block">سرویس پیامک فعال باشد</b>
                    <span className="text-[11px] text-[var(--ink-3)]">بدون این گزینه، ورود با کد پیامکی کار نمی‌کند.</span>
                  </span>
                </label>
                <label className="flex items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-[12px]">
                  <input type="checkbox" name="smsDevMode" defaultChecked={settings.smsDevMode} className="mt-0.5 h-4 w-4 accent-[var(--brand)]" />
                  <span>
                    <b className="block">حالت توسعه (بدون ارسال واقعی)</b>
                    <span className="text-[11px] text-[var(--ink-3)]">کد به‌جای پیامک در لاگ و صفحهٔ ورود نشان داده می‌شود.</span>
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy === "diag"}
                  onClick={async () => {
                    setBusy("diag");
                    setSmsSteps(null);
                    try {
                      const formData = smsFormRef.current ? new FormData(smsFormRef.current) : undefined;
                      const result = await runSmsDiagnostics(formData);
                      if (!result.ok) {
                        toast.error(result.message || "تست انجام نشد.");
                        return;
                      }
                      setSmsSteps(result.data?.steps || []);
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  {busy === "diag" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  تست اتصال (با مقادیر همین فرم)
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busy === "sms"}>
                  {busy === "sms" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  ذخیره
                </Button>
              </div>
            </form>

            {smsSteps ? (
              <div className="mt-3 rounded-xl border border-[var(--line)] p-3">
                <div className="mb-1 text-[12px] font-bold">نتیجهٔ تست اتصال</div>
                <ProbeList steps={smsSteps} />
              </div>
            ) : null}
          </Card>

          <Card>
            <SectionHeader icon={ShieldCheck} title="ارسال آزمایشی" description="یک پیام واقعی به شمارهٔ زیر می‌فرستد (هزینه دارد)." />
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit("test", async (formData) => sendTestSms(formData), new FormData(event.currentTarget));
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <div className="min-w-[180px] flex-1">
                <Label htmlFor="testPhone">شمارهٔ گیرنده</Label>
                <Input
                  id="testPhone"
                  name="phone"
                  dir="ltr"
                  className="numeric text-left"
                  value={testPhone}
                  onChange={(event) => setTestPhone(event.target.value)}
                  placeholder="09123456789"
                />
              </div>
              <Button type="submit" variant="soft" size="sm" disabled={busy === "test"}>
                {busy === "test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5" />}
                ارسال آزمایشی
              </Button>
            </form>

            <div className="mt-3">
              <div className="mb-1.5 text-[12px] font-bold">آخرین ارسال‌ها</div>
              {recentSms.length ? (
                <ul className="space-y-1">
                  {recentSms.map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="ltr numeric font-semibold">{faDigits(log.phone)}</span>
                      <span className="flex items-center gap-1.5">
                        <StatusPill
                          ok={log.status === "sent" || log.status === "dev"}
                          okLabel="ارسال"
                          failLabel={log.status === "skipped" ? "رد شد" : "خطا"}
                        />
                        <span className="text-[10px] text-[var(--ink-4)]">
                          {log.kind} · {log.transport || "—"}
                        </span>
                      </span>
                      <span className="text-[10px] text-[var(--ink-4)]">{datetimeFa(log.createdAt)}</span>
                      {log.error ? <span className="w-full text-[10px] text-[var(--danger)]">{log.error}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-[11.5px] text-[var(--ink-4)]">ارسالی ثبت نشده است.</p>
              )}
              <FieldHint>کد تأیید در لاگ ذخیره نمی‌شود؛ فقط وضعیت تحویل.</FieldHint>
            </div>
          </Card>
        </TabsContent>

        {/* ─────────────────────────── هوش مصنوعی ─────────────────────────── */}
        <TabsContent value="ai" className="space-y-3">
          <Card>
            <SectionHeader
              icon={Sparkles}
              title="هوش مصنوعی — GapGPT"
              description="سرویس سازگار با OpenAI؛ یک کلید برای GPT، Claude، Gemini و DeepSeek با پرداخت ریالی."
              action={
                <div className="flex items-center gap-1.5">
                  {settings.aiEnabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="warn">خاموش</Badge>}
                  {settings.aiKeyConfigured ? <Badge tone="brand">کلید ذخیره شده</Badge> : <Badge>کلید نیست</Badge>}
                </div>
              }
            />

            <form
              ref={aiFormRef}
              onSubmit={(event) => {
                event.preventDefault();
                void submit("ai", saveAiSettings, new FormData(event.currentTarget));
              }}
              className="space-y-3"
            >
              <div>
                <Label>ارائه‌دهنده</Label>
                <Segmented
                  label="ارائه‌دهندهٔ هوش مصنوعی"
                  value={provider}
                  onChange={openProvider}
                  options={AI_PROVIDERS.map((entry) => ({ value: entry.id, label: entry.label, hint: entry.note }))}
                />
                <input type="hidden" name="aiProvider" value={provider} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="aiUrl">Base URL</Label>
                  <Input
                    id="aiUrl"
                    name="aiUrl"
                    dir="ltr"
                    className="text-left text-[12px]"
                    value={aiUrl}
                    onChange={(event) => setAiUrl(event.target.value)}
                    placeholder="https://api.gapgpt.ir/v1"
                  />
                  <FieldHint>مسیر /chat/completions خودش اضافه می‌شود.</FieldHint>
                </div>
                <div>
                  <Label htmlFor="aiKey">کلید API</Label>
                  <PasswordInput
                    id="aiKey"
                    name="aiKey"
                    placeholder={settings.aiKeyConfigured ? "ذخیره شده — برای تغییر بنویس" : "sk-…"}
                    autoComplete="new-password"
                  />
                  <FieldHint>رمزنگاری‌شده روی سرور می‌ماند و هرگز به مرورگر نمی‌رود.</FieldHint>
                </div>
              </div>

              <div>
                <Label>مدل</Label>
                <ModelPicker value={aiModel} onChange={setAiModel} models={GAPGPT_MODELS} />
                {liveModels?.length ? (
                  <FieldHint>{faDigits(liveModels.length)} مدل از حساب خودت خوانده شد.</FieldHint>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="aiTrialDays">روز آزمایشی برای کاربر تازه</Label>
                  <Input id="aiTrialDays" name="aiTrialDays" inputMode="numeric" className="numeric" defaultValue={settings.aiTrialDays} />
                  <FieldHint>پیش‌فرض ۳ روز؛ پس از آن با حمایت مالی یا دسترسی دستی مدیر.</FieldHint>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-[12.5px]">
                    <input type="checkbox" name="aiEnabled" defaultChecked={settings.aiEnabled} className="h-4 w-4 accent-[var(--brand)]" />
                    بازنویسی هوشمند فعال باشد
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy === "models"}
                  onClick={async () => {
                    setBusy("models");
                    try {
                      const formData = aiFormRef.current ? new FormData(aiFormRef.current) : undefined;
                      const result = await listAiModels(formData);
                      if (result.ok) {
                        setLiveModels(result.data?.models || []);
                        toast.success(result.message || "فهرست مدل‌ها دریافت شد.");
                      } else {
                        toast.error(result.message || "دریافت فهرست انجام نشد.");
                      }
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  {busy === "models" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  خواندن مدل‌های حساب
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy === "aitest"}
                  onClick={async () => {
                    setBusy("aitest");
                    setAiSteps(null);
                    try {
                      const formData = aiFormRef.current ? new FormData(aiFormRef.current) : undefined;
                      const result = await testAiConnection(formData);
                      setAiSteps(result.data?.steps || null);
                      toast[result.ok ? "success" : "error"](result.message || "");
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  {busy === "aitest" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  تست اتصال
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busy === "ai"}>
                  {busy === "ai" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  ذخیره
                </Button>
              </div>
            </form>

            {aiSteps ? (
              <div className="mt-3 rounded-xl border border-[var(--line)] p-3">
                <div className="mb-1 text-[12px] font-bold">نتیجهٔ تست</div>
                <ProbeList steps={aiSteps} />
              </div>
            ) : null}

            {liveModels?.length ? (
              <div className="mt-3 rounded-xl border border-[var(--line)] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold">
                  <Info className="h-3.5 w-3.5" />
                  مدل‌های در دسترس حساب
                </div>
                <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto">
                  {liveModels.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAiModel(id)}
                      className={`ltr rounded-md border px-1.5 py-0.5 text-[10.5px] ${
                        aiModel === id ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]" : "border-[var(--line)] text-[var(--ink-3)]"
                      }`}
                      dir="ltr"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-3 rounded-xl bg-[var(--surface-2)] p-3 text-[11.5px] leading-6">
              <b>راهنمای سریع:</b> کلید را از پنل GapGPT بساز، اعتبار حساب را ریالی شارژ کن و همین‌جا ذخیره کن.
              برای حجم بالا و تأخیر کم، «DeepSeek V4.1 Flash با میزبانی ایران» پیشنهاد می‌شود.
            </div>
          </Card>
        </TabsContent>

        {/* ───────────────────────────── فونت ───────────────────────────── */}
        <TabsContent value="brand" className="space-y-3">
          <Card>
            <SectionHeader
              icon={Type}
              title="فونت و ظاهر سامانه"
              description="فونت دلخواه ایران‌سنس/وزیرمتن را بارگذاری کن تا کل سایت با آن نمایش داده شود."
              action={<Badge tone={settings.brandFontName ? "brand" : "neutral"}>{settings.brandFontName ? "سفارشی" : "پیش‌فرض"}</Badge>}
            />
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="space-y-2.5">
                <div className="rounded-xl border border-[var(--line)] p-3.5">
                  <div className="mb-1.5 flex items-center gap-2">
                    <Label className="mb-0">فونت فعلی</Label>
                    <Badge>{fontName || "وزیرمتن"}</Badge>
                  </div>
                  <p className="mb-2.5 text-[11.5px] leading-6 text-[var(--ink-3)]">
                    نمونهٔ نمایش: گزارش روزانه — تسک‌ها را بریز، گزارش تمیز تحویل بگیر. ۱۲۳۴۵۶۷۸۹۰
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => fontInputRef.current?.click()}>
                      <Upload className="h-3.5 w-3.5" />
                      بارگذاری فونت
                    </Button>
                    {fontName ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[var(--danger)]"
                        disabled={busy === "fontdel"}
                        onClick={async () => {
                          setBusy("fontdel");
                          try {
                            const result = await removeBrandFont();
                            toast[result.ok ? "success" : "error"](result.message || "");
                            if (result.ok) {
                              setFontName("");
                              router.refresh();
                            }
                          } finally {
                            setBusy(null);
                          }
                        }}
                      >
                        {busy === "fontdel" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        حذف فونت سفارشی
                      </Button>
                    ) : null}
                  </div>
                  <input
                    ref={fontInputRef}
                    type="file"
                    accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                    className="hidden"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      setBusy("fontupload");
                      try {
                        const formData = new FormData();
                        formData.set("font", file);
                        const result = await uploadBrandFont(formData);
                        if (result.ok) {
                          setFontName(result.data?.name || "");
                          toast.success(result.message || "فونت بارگذاری شد.");
                          router.refresh();
                        } else {
                          toast.error(result.message || "بارگذاری انجام نشد.");
                        }
                      } finally {
                        setBusy(null);
                      }
                    }}
                  />
                  {busy === "fontupload" ? (
                    <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-[var(--brand)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      در حال بارگذاری…
                    </p>
                  ) : null}
                </div>
                <FieldHint>حداکثر ۲ مگابایت · woff2 سبک‌ترین و پیشنهادی است · تغییر فوراً روی همهٔ صفحات اعمال می‌شود.</FieldHint>
              </div>

              <div className="rounded-xl bg-[var(--surface-2)] p-3.5">
                <div className="mb-1.5 text-[12px] font-bold">پیش‌نمایش فونت</div>
                <p className="text-[19px] font-extrabold leading-9">تسک‌ها را بریز، گزارش تمیز تحویل بگیر.</p>
                <p className="mt-1 text-[13px] leading-7 text-[var(--ink-2)]">
                  پیاده‌سازی صفحهٔ ورود — انجام شد — ۳ ساعت · پیشرفت ۸۵٪ ·پروژه: سامانهٔ داخلی
                </p>
                <p className="mt-2 text-[11.5px] text-[var(--ink-4)]">
                  اگر گلیف‌ها مربع دیده شدند، فونت فاقد حروف فارسی است؛ فونت دیگری بارگذاری کن.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* ───────────────────────────── حمایت ───────────────────────────── */}
        <TabsContent value="donation">
          <Card>
            <SectionHeader
              icon={Coffee}
              title="دکمهٔ «برای من قهوه بخر»"
              description="این دکمه در لندینگ، سایدبار و صفحهٔ قفل هوش مصنوعی دیده می‌شود."
              action={settings.donationEnabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="warn">پنهان</Badge>}
            />
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit("donation", saveDonationSettings, new FormData(event.currentTarget));
              }}
              className="space-y-3"
            >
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
                  <Label htmlFor="donationCardNumber">شمارهٔ کارت</Label>
                  <Input
                    id="donationCardNumber"
                    name="donationCardNumber"
                    dir="ltr"
                    className="numeric text-left"
                    defaultValue={settings.donationCardNumber}
                    placeholder="6037991234567890"
                  />
                  <FieldHint>فقط رقم؛ برای نمایش گروه‌بندی می‌شود.</FieldHint>
                </div>
                <div>
                  <Label htmlFor="donationUrl">نشانی حمایت آنلاین (اختیاری)</Label>
                  <Input id="donationUrl" name="donationUrl" dir="ltr" className="text-left text-[12px]" defaultValue={settings.donationUrl} />
                </div>
              </div>
              <div>
                <Label htmlFor="donationQuickAmounts">مبلغ‌های پیشنهادی (تومان، با کاما)</Label>
                <Input
                  id="donationQuickAmounts"
                  name="donationQuickAmounts"
                  dir="ltr"
                  className="numeric text-left"
                  defaultValue={settings.donationQuickAmounts}
                />
              </div>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="donationEnabled" defaultChecked={settings.donationEnabled} className="h-4 w-4 accent-[var(--brand)]" />
                دکمه در سایت و پنل نمایش داده شود
              </label>
              <div className="rounded-xl bg-[var(--surface-2)] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold">
                  <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
                  پیش‌نمایش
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
          </Card>
        </TabsContent>

        {/* ───────────────────────────── عمومی ───────────────────────────── */}
        <TabsContent value="general">
          <Card>
            <SectionHeader icon={KeyRound} title="هویت و امنیت ورود" description="نام سامانه، پشتیبانی و اعتبار کد یک‌بارمصرف." />
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit("general", saveGeneralSettings, new FormData(event.currentTarget));
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="siteName">نام سامانه</Label>
                  <Input id="siteName" name="siteName" defaultValue={settings.siteName} />
                </div>
                <div>
                  <Label htmlFor="supportPhone">شمارهٔ پشتیبانی</Label>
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
                  <FieldHint>بین ۶۰ تا ۶۰۰ ثانیه؛ پیش‌فرض ۱۲۰.</FieldHint>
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
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
