"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Search, UserPlus, Shield, ShieldOff, Ban, CheckCircle2, Sparkles, KeyRound, Trash2, ChevronLeft, ChevronRight, Pencil, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldError, FieldHint, Input, Label, PasswordInput, Select } from "@/components/ui/field";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { faDigits, datetimeFa } from "@/lib/fa";
import {
  adminResetPassword,
  blockAiAccess,
  createUserAction,
  deleteUserAction,
  grantAiAccess,
  setUserActive,
  setUserRole,
  updateUserProfile
} from "@/app/actions/admin";

type AdminUser = {
  id: string;
  phone: string;
  name: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  aiAccessUntil: string | null;
  aiBlocked: boolean;
  hasPassword: boolean;
  workspaceUpdatedAt: string | null;
  sessions: number;
  smsCount: number;
};

export function UsersClient({
  users,
  total,
  page,
  perPage,
  query,
  role,
  state
}: {
  users: AdminUser[];
  total: number;
  page: number;
  perPage: number;
  query: string;
  role: string;
  state: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = React.useState(query);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [passwordUser, setPasswordUser] = React.useState<AdminUser | null>(null);
  const [aiUser, setAiUser] = React.useState<AdminUser | null>(null);
  const [editUser, setEditUser] = React.useState<AdminUser | null>(null);

  const pages = Math.max(1, Math.ceil(total / perPage));

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`/admin/users?${next.toString()}`);
  }

  async function run(key: string, fn: () => Promise<{ ok: boolean; message?: string }>) {
    setBusy(key);
    try {
      const result = await fn();
      if (result.ok) toast.success(result.message || "انجام شد.");
      else toast.error(result.message || "انجام نشد.");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="card mb-3 flex flex-wrap items-center gap-2 p-2.5">
        <form
          className="relative min-w-[170px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            updateParam("q", search);
          }}
        >
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-4)]" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جست‌وجو با شماره یا نام"
            className="h-9 pr-9 text-[13px]"
            aria-label="جست‌وجوی کاربر"
          />
        </form>
        <Select value={role} onChange={(event) => updateParam("role", event.target.value)} className="h-9 w-auto text-[12px]" aria-label="نقش">
          <option value="">همه‌ی نقش‌ها</option>
          <option value="USER">کاربر</option>
          <option value="ADMIN">مدیر</option>
        </Select>
        <Select value={state} onChange={(event) => updateParam("state", event.target.value)} className="h-9 w-auto text-[12px]" aria-label="وضعیت">
          <option value="">همه‌ی وضعیت‌ها</option>
          <option value="active">فعال</option>
          <option value="suspended">تعلیق‌شده</option>
        </Select>
        <Badge>{faDigits(total)} کاربر</Badge>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-3.5 w-3.5" />
          کاربر جدید
        </Button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-[12.5px]">
            <thead className="bg-[var(--surface-2)] text-[11px] text-[var(--ink-3)]">
              <tr>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">کاربر</th>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">نقش</th>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">وضعیت</th>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">هوش مصنوعی</th>
                <th className="hidden whitespace-nowrap px-3 py-2 font-semibold md:table-cell">آخرین ورود</th>
                <th className="whitespace-nowrap px-3 py-2 font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-[var(--ink-4)]">
                    کاربری با این صافی پیدا نشد.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const aiActive = user.aiAccessUntil && new Date(user.aiAccessUntil) > new Date() && !user.aiBlocked;
                  return (
                    <tr key={user.id} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2">
                        <div className="font-semibold">{user.name || "بدون نام"}</div>
                        <div className="ltr numeric text-[11px] text-[var(--ink-4)]">{faDigits(user.phone)}</div>
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={user.role === "ADMIN" ? "brand" : "neutral"}>{user.role === "ADMIN" ? "مدیر" : "کاربر"}</Badge>
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={user.isActive ? "ok" : "danger"}>{user.isActive ? "فعال" : "تعلیق"}</Badge>
                      </td>
                      <td className="px-3 py-2">
                        {user.aiBlocked ? (
                          <Badge tone="danger">بسته</Badge>
                        ) : aiActive ? (
                          <Badge tone="brand">{faDigits(Math.ceil((new Date(user.aiAccessUntil!).getTime() - Date.now()) / 86400000))} روز</Badge>
                        ) : (
                          <Badge tone="warn">تمام</Badge>
                        )}
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-2 text-[11px] text-[var(--ink-3)] md:table-cell">
                        {user.lastLoginAt ? datetimeFa(user.lastLoginAt) : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={user.isActive ? "تعلیق" : "فعال‌سازی"}
                            title={user.isActive ? "تعلیق" : "فعال‌سازی"}
                            disabled={busy === `active-${user.id}`}
                            onClick={() => void run(`active-${user.id}`, () => setUserActive(user.id, !user.isActive))}
                          >
                            {user.isActive ? <Ban className="h-3.5 w-3.5 text-[var(--danger)]" /> : <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="ویرایش اطلاعات"
                            title="ویرایش اطلاعات"
                            onClick={() => setEditUser(user)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="تغییر نقش"
                            title={user.role === "ADMIN" ? "تبدیل به کاربر" : "ارتقا به مدیر"}
                            disabled={busy === `role-${user.id}`}
                            onClick={() => void run(`role-${user.id}`, () => setUserRole(user.id, user.role === "ADMIN" ? "USER" : "ADMIN"))}
                          >
                            {user.role === "ADMIN" ? <ShieldOff className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="دسترسی هوش مصنوعی"
                            title="دسترسی هوش مصنوعی"
                            onClick={() => setAiUser(user)}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="تغییر رمز"
                            title="تغییر رمز"
                            onClick={() => setPasswordUser(user)}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="حذف"
                            title="حذف"
                            className="hover:text-[var(--danger)]"
                            disabled={busy === `del-${user.id}`}
                            onClick={() => {
                              if (!confirm(`حساب ${user.phone} و همه‌ی داده‌هایش حذف شود؟`)) return;
                              void run(`del-${user.id}`, () => deleteUserAction(user.id));
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pages > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))}>
            <ChevronRight className="h-3.5 w-3.5" />
            قبلی
          </Button>
          <span className="numeric text-[12px] text-[var(--ink-3)]">
            {faDigits(page)} از {faDigits(pages)}
          </span>
          <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => updateParam("page", String(page + 1))}>
            بعدی
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}

      {/* ساخت کاربر */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size="sm">
          <DialogHeader title="کاربر جدید" description="کاربر بدون رمز ساخته می‌شود و با کد پیامکی وارد می‌شود." />
          <form
            action={async (formData) => {
              const result = await createUserAction(formData);
              if (result.ok) {
                toast.success(result.message || "ساخته شد.");
                setCreateOpen(false);
                router.refresh();
              } else {
                toast.error(result.message || "ساخته نشد.");
              }
            }}
            className="space-y-3"
          >
            <div>
              <Label htmlFor="new-phone">شماره‌ی موبایل</Label>
              <Input id="new-phone" name="phone" dir="ltr" className="numeric text-left" placeholder="09123456789" required />
            </div>
            <div>
              <Label htmlFor="new-name">نام</Label>
              <Input id="new-name" name="name" placeholder="نام نمایشی" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="new-role">نقش</Label>
                <Select id="new-role" name="role" defaultValue="USER">
                  <option value="USER">کاربر</option>
                  <option value="ADMIN">مدیر</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="new-ai">دسترسی هوش مصنوعی (روز)</Label>
                <Input id="new-ai" name="aiDays" inputMode="numeric" defaultValue="0" className="numeric" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                انصراف
              </Button>
              <Button type="submit" variant="primary">
                ساخت
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <EditUserDialog user={editUser} onClose={() => setEditUser(null)} />
      <PasswordDialog user={passwordUser} onClose={() => setPasswordUser(null)} />
      <AiDialog user={aiUser} onClose={() => setAiUser(null)} />
    </div>
  );
}

function PasswordDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent size="sm">
        <DialogHeader title="تعیین رمز کاربر" description={user ? `${user.name || "کاربر"} — ${user.phone}` : ""} />
        <div>
          <Label htmlFor="admin-password">رمز تازه</Label>
          <PasswordInput id="admin-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <p className="mt-1.5 text-[11.5px] text-[var(--ink-3)]">حداقل ۸ نویسه با یک حرف و یک عدد. همه‌ی نشست‌های کاربر بسته می‌شود.</p>
          <FieldError>{error}</FieldError>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={busy || password.length < 8}
            onClick={async () => {
              if (!user) return;
              setBusy(true);
              setError(null);
              try {
                const result = await adminResetPassword(user.id, password);
                if (!result.ok) {
                  setError(result.message || "تغییر نکرد.");
                  return;
                }
                toast.success(result.message || "رمز تغییر کرد.");
                setPassword("");
                onClose();
                router.refresh();
              } finally {
                setBusy(false);
              }
            }}
          >
            ثبت رمز
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AiDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const router = useRouter();
  const [days, setDays] = React.useState("30");
  const [busy, setBusy] = React.useState(false);

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent size="sm">
        <DialogHeader
          title="دسترسی هوش مصنوعی"
          description={user ? `${user.name || "کاربر"} — ${user.phone}` : ""}
        />
        {user ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-2)] p-3 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-3)]">وضعیت فعلی</span>
                <Badge tone={user.aiBlocked ? "danger" : user.aiAccessUntil ? "brand" : "warn"}>
                  {user.aiBlocked ? "بسته" : user.aiAccessUntil ? datetimeFa(user.aiAccessUntil) : "بدون دسترسی"}
                </Badge>
              </div>
            </div>
            <div>
              <Label htmlFor="ai-days">افزودن روز دسترسی</Label>
              <Input id="ai-days" inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value.replace(/[^\d]/g, ""))} className="numeric" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={busy || !Number(days)}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await grantAiAccess(user.id, Number(days) || 30);
                    toast[result.ok ? "success" : "error"](result.message || "");
                    if (result.ok) {
                      onClose();
                      router.refresh();
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                افزودن دسترسی
              </Button>
              <Button
                variant={user.aiBlocked ? "secondary" : "danger"}
                size="sm"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await blockAiAccess(user.id, !user.aiBlocked);
                    toast[result.ok ? "success" : "error"](result.message || "");
                    if (result.ok) {
                      onClose();
                      router.refresh();
                    }
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {user.aiBlocked ? "باز کردن دسترسی" : "بستن دسترسی"}
              </Button>
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>بستن</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


/** ویرایش اطلاعات پایهٔ کاربر: نام، شماره، نقش، وضعیت و تاریخ دسترسی هوش مصنوعی. */
function EditUserDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<"USER" | "ADMIN">("USER");
  const [active, setActive] = React.useState(true);
  const [aiDays, setAiDays] = React.useState("0");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhone(user.phone);
    setRole(user.role);
    setActive(user.isActive);
    setAiDays("0");
    setError(null);
  }, [user]);

  if (!user) return null;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const days = Number(aiDays || 0);
      const currentUntil = user!.aiAccessUntil ? new Date(user!.aiAccessUntil) : null;
      const base = currentUntil && currentUntil > new Date() ? currentUntil : new Date();
      const until = days > 0 ? new Date(base.getTime() + days * 86400000) : currentUntil;
      const result = await updateUserProfile({
        userId: user!.id,
        name,
        phone,
        role,
        isActive: active,
        aiAccessUntil: until ? until.toISOString() : null
      });
      if (!result.ok) {
        setError(result.message || "ذخیره نشد.");
        return;
      }
      toast.success(result.message || "ذخیره شد.");
      onClose();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent size="sm">
        <DialogHeader
          title="ویرایش اطلاعات کاربر"
          description={`شناسه: ${user.id.slice(-6)} · ایجاد: ${datetimeFa(user.createdAt)}`}
        />
        <div className="space-y-3">
          <div>
            <Label htmlFor="edit-name">نام</Label>
            <Input id="edit-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="نام نمایشی" />
          </div>
          <div>
            <Label htmlFor="edit-phone">شمارهٔ موبایل</Label>
            <Input
              id="edit-phone"
              dir="ltr"
              className="numeric text-left"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="09xxxxxxxxx"
            />
            <FieldHint>تغییر شماره، نشست‌های فعلی کاربر را می‌بندد.</FieldHint>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="edit-role">نقش</Label>
              <Select id="edit-role" value={role} onChange={(event) => setRole(event.target.value as "USER" | "ADMIN")}>
                <option value="USER">کاربر</option>
                <option value="ADMIN">مدیر</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-ai">افزودن دسترسی AI (روز)</Label>
              <Input id="edit-ai" inputMode="numeric" className="numeric" value={aiDays} onChange={(event) => setAiDays(event.target.value.replace(/[^\d]/g, ""))} />
              <FieldHint>{user.aiAccessUntil ? `فعلی تا ${datetimeFa(user.aiAccessUntil)}` : "بدون دسترسی"}</FieldHint>
            </div>
          </div>
          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
            حساب فعال باشد
          </label>
          <FieldError>{error}</FieldError>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="primary" onClick={save} disabled={busy || !phone.trim()}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            ذخیرهٔ تغییرات
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
