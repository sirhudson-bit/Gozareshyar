"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sanitizeWorkspace } from "@/lib/workspace";
import type { WorkspaceData } from "@/lib/types";

export type SaveResult = { ok: boolean; message?: string; updatedAt?: string; version?: number };

const MAX_BYTES = 2_500_000;

/** ذخیره‌ی فضای کاربر — کل داده یک JSON است و اعتبارسنجی سمت سرور انجام می‌شود. */
export async function saveWorkspace(data: unknown): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده؛ دوباره وارد شو." };

  const serialized = JSON.stringify(data || {});
  if (serialized.length > MAX_BYTES) {
    return { ok: false, message: "حجم داده بیش از حد مجاز است؛ تاریخچه را پاک کن یا پشتیبان بگیر." };
  }

  const clean = sanitizeWorkspace(data);
  const record = await prisma.workspace.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: clean as unknown as object, version: 1 },
    update: { data: clean as unknown as object, version: { increment: 1 } }
  });
  revalidatePath("/app");
  return { ok: true, updatedAt: record.updatedAt.toISOString(), version: record.version };
}

export async function loadWorkspace(): Promise<WorkspaceData | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const record = await prisma.workspace.findUnique({ where: { userId: user.id } });
  if (!record) return null;
  return sanitizeWorkspace(record.data);
}

/** حذف کامل داده‌ی کاربر (با تأیید صریح در UI) */
export async function wipeWorkspace(): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "نشست منقضی شده." };
  await prisma.workspace.deleteMany({ where: { userId: user.id } });
  revalidatePath("/app");
  return { ok: true };
}
