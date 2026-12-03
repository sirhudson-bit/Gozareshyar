"use client";

import * as React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Lock, LogOut, ShieldCheck, Sparkles, Trash2, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldError, FieldHint, Input, Label, PasswordInput } from "@/components/ui/field";
import { setPasswordAction, removePasswordAction, updateProfileAction, logoutAction } from "@/app/actions/auth";
import { DonateButton, type DonationConfig } from "@/components/donate-button";
import { faDigits, datetimeFa } from "@/lib/fa";

type Props = {
  user: {
    id: string;
    name: string;
    phone: string;
    role: string;
    hasPassword: boolean;
    aiAllowed: boolean;
    aiReason: string;
    aiDaysLeft: number;
    aiTrialDays: number;
    aiTrialEndsAt: string | null;
  };
  donation: DonationConfig;
  sessions: { id: string; current: boolean; ua: string; ip: string; lastSeenAt: string }[];
};

export function ProfileClient({ user, donation, sessions }: Props) {
  const router = useRouter();
  const [name, setName] = React.useState(user.name);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [hasPassword, setHasPassword] = React.useState(user.hasPassword);

  async function saveName() {
    setBusy(true);
    try {
      const body = new FormData();
      body.set("name", name);
      const result = await updateProfileAction(body);
      if (!result.ok) {
        toast.error(result.message || "ذخیره نشد.");
        return;
      }
      toast.success("نام به‌روزرسانی شد.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("رمز و تکرار آن یکسان نیستند.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.set("password", password);
      body.set("confirm", confirm);
      const result = await setPasswordAction(body);
      if (!result.ok) {
        setError(result.message || "رمز ثبت نشد.");
        return;
      }
      toast.success(result.message || "رمز ثبت شد.");
      setPassword("");
      setConfirm("");
      setHasPassword(true);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function removePassword() {
    setBusy(true);
    try {
      const result = await removePasswordAction();
      if (!result.ok) {
        toast.error(result.message || "حذف نشد.");
        return;
      }
      toast.success(result.message || "رمز حذف شد.");
      setHasPassword(false);
      setPassword("");
      setConfirm("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <section className="card p-4">
        <h2 className="mb-3 text-[13.5px] font-extrabold">اطلاعات حساب</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="profile-name">نام نمایشی</Label>
            <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="نام و نام خانوادگی" />
          </div>
          <div>
            <Label htmlFor="profile-phone">شماره‌ی موبایل</Label>
            <Input id="profile-phone" value={user.phone} dir="ltr" className="numeric text-left" readOnly disabled />
            <FieldHint>تغییر شماره فقط از پشتیبانی.</FieldHint>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="primary" size="sm" onClick={saveName} disabled={busy || name === user.name}>
            ذخیره‌ی نام
          </Button>
        </div>
      </section>

      <section className="card p-4">
        <div className="mb-1.5 flex items-center gap-2">
          <Lock className="h-4 w-4 text-[var(--brand)]" />
          <h2 className="text-[13.5px] font-extrabold">رمز عبور (اختیاری)</h2>
          {hasPassword ? <Badge tone="ok">فعال</Badge> : <Badge>تنظیم نشده</Badge>}
        </div>
        <p className="mb-3 text-[12px] leading-6 text-[var(--ink-3)]">
          ورود پیش‌فرض با کد پیامکی است. رمز فقط یک راه سریع‌تر است و بازیابی آن هم با کد پیامکی انجام می‌شود.
        </p>

        <form onSubmit={savePassword} noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="new-pass">{hasPassword ? "رمز تازه" : "تعیین رمز"}</Label>
              <PasswordInput id="new-pass" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="confirm-pass">تکرار رمز</Label>
              <PasswordInput id="confirm-pass" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
            </div>
          </div>
          <FieldHint>حداقل ۸ نویسه با دست‌کم یک حرف و یک عدد. با تغییر رمز، نشست‌های دیگر بسته می‌شوند.</FieldHint>
          <FieldError>{error}</FieldError>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {hasPassword ? (
              <Button type="button" variant="ghost" size="sm" className="text-[var(--danger)]" onClick={removePassword} disabled={busy}>
                <Trash2 className="h-3.5 w-3.5" />
                حذف رمز
              </Button>
            ) : null}
            <Button type="submit" variant="primary" size="sm" disabled={busy || password.length < 8}>
              {hasPassword ? "تغییر رمز" : "ثبت رمز"}
            </Button>
          </div>
        </form>
      </section>

      <section className="card p-4" id="support">
        <div className="mb-1.5 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[13.5px] font-extrabold">دسترسی هوش مصنوعی</h2>
          {user.aiAllowed ? (
            <Badge tone={user.aiReason === "trial" ? "brand" : "ok"}>
              {user.aiReason === "trial" ? `${faDigits(user.aiDaysLeft)} روز باقی` : "فعال"}
            </Badge>
          ) : (
            <Badge tone="warn">غیرفعال</Badge>
          )}
        </div>
        <p className="text-[12px] leading-6 text-[var(--ink-3)]">
          {user.aiAllowed
            ? user.aiReason === "trial"
              ? `دورهٔ آزمایشی ${faDigits(user.aiTrialDays)} روزه است. ${user.aiTrialEndsAt ? `پایان: ${datetimeFa(user.aiTrialEndsAt).split("—")[0]?.trim()}` : ""}`
              : "این حساب دسترسی کامل به بازنویسی هوشمند دارد."
            : user.aiReason === "expired"
              ? "دورهٔ آزمایشی به پایان رسیده است. پروژه رایگان است و فقط هوش مصنوعی هزینه دارد؛ با حمایت مالی ادامه بده."
              : "دسترسی هوش مصنوعی برای این حساب فعال نیست."}
        </p>
        {donation.enabled && !user.aiAllowed && user.aiReason === "expired" ? (
          <div className="mt-3">
            <DonateButton donation={donation} />
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <div className="mb-2 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--brand)]" />
          <h2 className="text-[13.5px] font-extrabold">نشست‌های فعال</h2>
        </div>
        <ul className="space-y-1.5">
          {sessions.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-2">
              <div className="min-w-0">
                <div className="truncate text-[11.5px] font-semibold">{session.ua ? shortUa(session.ua) : "دستگاه ناشناس"}</div>
                <div className="text-[10.5px] text-[var(--ink-4)]">
                  {session.ip || "IP نامشخص"} · {datetimeFa(session.lastSeenAt)}
                </div>
              </div>
              {session.current ? <Badge tone="brand">همین دستگاه</Badge> : null}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-[var(--ink-4)]">نشست‌های دیگر با تغییر رمز یا خروج، بسته می‌شوند.</p>
      </section>

      <section className="card p-4">
        <h2 className="mb-2 text-[13.5px] font-extrabold">حمایت از پروژه</h2>
        <p className="mb-3 text-[12px] leading-6 text-[var(--ink-3)]">
          استفاده از گزارش‌یار رایگان است و می‌ماند. اگر برایت مفید بود، هزینه‌ی سرور و هوش مصنوعی را با یک قهوه جبران کن.
        </p>
        {donation.enabled ? <DonateButton donation={donation} /> : <p className="text-[12px] text-[var(--ink-4)]">راه‌های حمایت هنوز تنظیم نشده است.</p>}
      </section>

      <section className="card p-4">
        <form action={logoutAction}>
          <Button type="submit" variant="secondary" size="sm">
            <LogOut className="h-3.5 w-3.5" />
            خروج از حساب
          </Button>
        </form>
      </section>
    </div>
  );
}

function shortUa(ua: string): string {
  const lower = ua.toLowerCase();
  const browser = lower.includes("edg/")
    ? "Edge"
    : lower.includes("chrome")
      ? "Chrome"
      : lower.includes("firefox")
        ? "Firefox"
        : lower.includes("safari")
          ? "Safari"
          : "مرورگر";
  const os = lower.includes("windows") ? "Windows" : lower.includes("android") ? "Android" : lower.includes("iphone") || lower.includes("ipad") ? "iOS" : lower.includes("mac") ? "macOS" : lower.includes("linux") ? "Linux" : "";
  return os ? `${browser} · ${os}` : browser;
}
