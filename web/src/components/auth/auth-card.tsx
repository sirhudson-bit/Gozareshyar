"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, MessageSquareCode, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldError, FieldHint, Input, Label, PasswordInput } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requestLoginCode, verifyLoginCode, loginWithPassword, resetPasswordAction } from "@/app/actions/auth";
import { normalizePersian } from "@/lib/fa";

function latinDigits(value: string) {
  return normalizePersian(value)
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function AuthCard({
  initialMode = "login",
  next = "/dashboard",
  smsUnavailable = false
}: {
  initialMode?: "login" | "register";
  next?: string;
  smsUnavailable?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"code" | "password">(smsUnavailable ? "password" : "code");
  const [phase, setPhase] = React.useState<"phone" | "code" | "reset">("phone");
  const [mode, setMode] = React.useState<"login" | "register" | "reset">(initialMode === "register" ? "register" : "login");

  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [devCode, setDevCode] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [countdown, setCountdown] = React.useState(0);
  const codeRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  React.useEffect(() => {
    if (phase === "code") setTimeout(() => codeRef.current?.focus(), 80);
  }, [phase]);

  async function onRequestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const body = new FormData();
      body.set("phone", latinDigits(phone));
      body.set("purpose", mode === "reset" ? "RESET" : "LOGIN");
      const result = await requestLoginCode(body);
      if (!result.ok) {
        setError(result.message || "درخواست کد انجام نشد.");
        return;
      }
      setPhase("code");
      setCountdown(60);
      const ttl = result.data?.ttl ?? 120;
      toast.success(`کد تأیید پیامک شد. اعتبار: ${Math.max(1, Math.round(ttl / 60))} دقیقه`);
      if (result.data?.devCode) {
        setDevCode(result.data.devCode);
        toast.message("حالت توسعه: کد در همین صفحه نمایش داده می‌شود.");
      }
    } finally {
      setPending(false);
    }
  }

  async function onVerifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const body = new FormData();
      body.set("phone", latinDigits(phone));
      body.set("code", latinDigits(code));
      body.set("purpose", mode === "reset" ? "RESET" : "LOGIN");
      body.set("next", next);
      if (mode === "reset") {
        setPhase("reset");
        return;
      }
      const result = await verifyLoginCode(body);
      if (!result.ok) {
        setError(result.message || "کد تأیید نشد.");
        return;
      }
      toast.success(mode === "register" ? "حساب ساخته شد؛ خوش آمدی." : "خوش برگشتی.");
      // مقصد را کاربر انتخاب می‌کند: ?next= مقدم است؛ ادمین تازه‌وارد هم مستقیم به میز کار می‌رود
      // (پیش‌تر همهٔ ادمین‌ها بی‌اجازه به /admin پرت می‌شدند).
      router.replace(result.data?.next || "/dashboard");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  async function onResetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const body = new FormData();
      body.set("phone", latinDigits(phone));
      body.set("code", latinDigits(code));
      body.set("password", newPassword);
      const result = await resetPasswordAction(body);
      if (!result.ok) {
        setError(result.message || "رمز جدید ثبت نشد.");
        return;
      }
      toast.success(result.message || "رمز ثبت شد.");
      setPassword("");
      setMode("login");
      setTab("password");
      setPhase("phone");
      setCode("");
      setNewPassword("");
    } finally {
      setPending(false);
    }
  }

  async function onPasswordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const body = new FormData();
      body.set("phone", latinDigits(phone));
      body.set("password", password);
      body.set("next", next);
      const result = await loginWithPassword(body);
      if (!result.ok) {
        setError(result.message || "ورود انجام نشد.");
        return;
      }
      toast.success("خوش برگشتی.");
      router.replace(result.data?.next || "/dashboard");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  const codeComplete = latinDigits(code).length === 6;

  return (
    <div className="w-full max-w-md">
      <div className="card p-5 sm:p-7">
        <div className="mb-5">
          <h1 className="text-xl font-extrabold">
            {mode === "register" ? "ساخت حساب رایگان" : mode === "reset" ? "بازیابی دسترسی" : "ورود به گزارش‌یار"}
          </h1>
          <p className="mt-1.5 text-[13px] leading-6 text-[var(--ink-3)]">
            {mode === "reset"
              ? "کد پیامکی را وارد کن و رمز تازه بگذار."
              : "با شماره‌ی موبایل وارد شو؛ رمز لازم نیست. اگر رمز گذاشته باشی، از تب رمز هم می‌توانی وارد شوی."}
          </p>
        </div>

        {mode !== "reset" ? (
          <Tabs value={tab} onValueChange={(value) => { setTab(value as "code" | "password"); setError(null); }}>
            <TabsList className="mb-4 w-full">
              <TabsTrigger value="code" className="flex-1">
                <MessageSquareCode className="h-4 w-4" />
                ورود با کد پیامکی
              </TabsTrigger>
              <TabsTrigger value="password" className="flex-1">
                <KeyRound className="h-4 w-4" />
                ورود با رمز
              </TabsTrigger>
            </TabsList>

            {smsUnavailable ? (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-[var(--warn)]/35 bg-[color-mix(in_srgb,var(--warn)_12%,transparent)] px-3 py-2.5 text-[12px] leading-6">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
                <span>
                  ارسال پیامک هنوز روی این نصب فعال نشده است. اگر رمز داری از تب «ورود با رمز» استفاده کن؛
                  در غیر این صورت با پشتیبانی تماس بگیر.
                </span>
              </div>
            ) : null}

            <TabsContent value="code">
              {phase === "phone" ? (
                <form onSubmit={onRequestCode} noValidate>
                  <Label htmlFor="phone">شماره‌ی موبایل</Label>
                  <Input
                    id="phone"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    dir="ltr"
                    className="text-left numeric"
                    required
                  />
                  <FieldHint>پیامک فقط برای ورود و تأیید شماره استفاده می‌شود.</FieldHint>
                  <FieldError>{error}</FieldError>
                  <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={pending || smsUnavailable}>
                    {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    دریافت کد تأیید
                  </Button>
                  {smsUnavailable ? (
                    <button
                      type="button"
                      className="mt-2 w-full text-center text-[12.5px] font-semibold text-[var(--brand)]"
                      onClick={() => setTab("password")}
                    >
                      رفتن به ورود با رمز
                    </button>
                  ) : null}
                </form>
              ) : (
                <form onSubmit={onVerifyCode} noValidate>
                  <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-[12.5px]">
                    <span className="text-[var(--ink-3)]">کد برای این شماره فرستاده شد:</span>
                    <span className="ltr numeric font-bold">{latinDigits(phone)}</span>
                  </div>
                  <Label htmlFor="otp">کد شش‌رقمی</Label>
                  <Input
                    id="otp"
                    ref={codeRef}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="——————"
                    value={code}
                    onChange={(event) => setCode(latinDigits(event.target.value).replace(/\D/g, "").slice(0, 6))}
                    dir="ltr"
                    className="text-center text-xl tracking-[0.5em] numeric h-14"
                  />
                  {devCode ? (
                    <div className="mt-2 flex items-center gap-2 rounded-lg bg-[color-mix(in_srgb,var(--warn)_16%,transparent)] px-3 py-2 text-[12px]">
                      <Badge tone="warn">حالت توسعه</Badge>
                      <span className="ltr numeric font-bold">{devCode}</span>
                    </div>
                  ) : null}
                  <div className="mt-1.5 flex items-center justify-between text-[12px]">
                    <span className="text-[var(--ink-4)]">
                      {countdown > 0 ? `${countdown} ثانیه تا ارسال دوباره` : "کد نرسید؟"}
                    </span>
                    <button
                      type="button"
                      className="font-semibold text-[var(--brand)] disabled:opacity-50"
                      disabled={countdown > 0 || pending}
                      onClick={() => {
                        setCode("");
                        const form = new FormData();
                        form.set("phone", latinDigits(phone));
                        form.set("purpose", "LOGIN");
                        setPending(true);
                        requestLoginCode(form)
                          .then((result) => {
                            if (result.ok) {
                              setCountdown(60);
                              toast.success("کد دوباره فرستاده شد.");
                              if (result.data?.devCode) setDevCode(result.data.devCode);
                            } else {
                              setError(result.message || "ارسال دوباره انجام نشد.");
                            }
                          })
                          .finally(() => setPending(false));
                      }}
                    >
                      ارسال دوباره
                    </button>
                  </div>
                  <FieldError>{error}</FieldError>
                  <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={pending || !codeComplete}>
                    {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    تأیید و ورود
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2 w-full"
                    onClick={() => {
                      setPhase("phone");
                      setCode("");
                      setError(null);
                    }}
                  >
                    تغییر شماره
                  </Button>
                </form>
              )}
            </TabsContent>

            <TabsContent value="password">
              <form onSubmit={onPasswordLogin} noValidate>
                <Label htmlFor="phone-pw">شماره‌ی موبایل</Label>
                <Input
                  id="phone-pw"
                  inputMode="tel"
                  autoComplete="username"
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  dir="ltr"
                  className="text-left numeric"
                  required
                />
                <div className="mt-3">
                  <Label htmlFor="password">رمز عبور</Label>
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>
                <FieldError>{error}</FieldError>
                <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={pending}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  ورود با رمز
                </Button>
                <button
                  type="button"
                  className="mt-3 w-full text-center text-[12.5px] font-semibold text-[var(--brand)]"
                  onClick={() => {
                    setMode("reset");
                    setPhase("phone");
                    setError(null);
                  }}
                >
                  رمزم را فراموش کرده‌ام
                </button>
              </form>
            </TabsContent>
          </Tabs>
        ) : (
          <div>
            {phase === "phone" ? (
              <form onSubmit={onRequestCode} noValidate>
                <Label htmlFor="reset-phone">شماره‌ی موبایل حساب</Label>
                <Input
                  id="reset-phone"
                  inputMode="tel"
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  dir="ltr"
                  className="text-left numeric"
                  required
                />
                <FieldHint>اگر شماره در سامانه باشد، کد بازیابی پیامک می‌شود.</FieldHint>
                <FieldError>{error}</FieldError>
                <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={pending}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  دریافت کد بازیابی
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="mt-2 w-full"
                  onClick={() => {
                    setMode("login");
                    setPhase("phone");
                    setError(null);
                  }}
                >
                  بازگشت به ورود
                </Button>
              </form>
            ) : (
              <form onSubmit={onResetPassword} noValidate>
                <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-[12.5px]">
                  <span className="text-[var(--ink-3)]">کد بازیابی برای:</span>
                  <span className="ltr numeric font-bold">{latinDigits(phone)}</span>
                </div>
                <Label htmlFor="reset-code">کد شش‌رقمی</Label>
                <Input
                  id="reset-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(latinDigits(event.target.value).replace(/\D/g, "").slice(0, 6))}
                  dir="ltr"
                  className="text-center text-xl tracking-[0.5em] numeric h-14"
                />
                {devCode ? (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-[color-mix(in_srgb,var(--warn)_16%,transparent)] px-3 py-2 text-[12px]">
                    <Badge tone="warn">حالت توسعه</Badge>
                    <span className="ltr numeric font-bold">{devCode}</span>
                  </div>
                ) : null}
                <div className="mt-3">
                  <Label htmlFor="new-password">رمز تازه</Label>
                  <PasswordInput
                    id="new-password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                  <FieldHint>حداقل ۸ نویسه، با دست‌کم یک حرف و یک عدد.</FieldHint>
                </div>
                <FieldError>{error}</FieldError>
                <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" disabled={pending || !codeComplete || newPassword.length < 8}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  ثبت رمز تازه
                </Button>
                <FieldHint>با ثبت رمز، همه‌ی نشست‌های قبلی این حساب بسته می‌شوند.</FieldHint>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] text-[var(--ink-3)]">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">
          <ArrowLeft className="h-3.5 w-3.5" />
          بازگشت به صفحه‌ی اصلی
        </Link>
        {mode === "login" ? (
          <button
            type="button"
            className="font-semibold text-[var(--brand)]"
            onClick={() => {
              setMode("register");
              setPhase("phone");
              setTab("code");
              setError(null);
            }}
          >
            حساب ندارم؛ ثبت‌نام
          </button>
        ) : mode === "register" ? (
          <button
            type="button"
            className="font-semibold text-[var(--brand)]"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
          >
            حساب دارم؛ ورود
          </button>
        ) : null}
      </div>

      <p className="mt-3 px-1 text-[11.5px] leading-6 text-[var(--ink-4)]">
        ورود یعنی پذیرش <Link className="link" href="/terms">شرایط استفاده</Link> و <Link className="link" href="/privacy">حریم خصوصی</Link>.
      </p>
    </div>
  );
}
