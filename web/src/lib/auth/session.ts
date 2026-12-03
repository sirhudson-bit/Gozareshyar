import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/crypto";
import type { SessionUser } from "@/lib/types";

export const SESSION_COOKIE = "gy_session";
const SESSION_DAYS = 30;

export function sessionTokenHash(token: string): string {
  return sha256(token);
}

export async function createSession(userId: string, ip?: string, userAgent?: string): Promise<void> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      tokenHash: sessionTokenHash(token),
      userId,
      ip: (ip || "").slice(0, 60),
      userAgent: (userAgent || "").slice(0, 300),
      expiresAt
    }
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: sessionTokenHash(token) } }).catch(() => undefined);
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(userId: string, exceptToken?: string): Promise<void> {
  await prisma.session.deleteMany({
    where: { userId, ...(exceptToken ? { tokenHash: { not: sessionTokenHash(exceptToken) } } : {}) }
  });
}

export type CurrentUser = SessionUser & { sessionId: string };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sessionTokenHash(token) },
    include: { user: true }
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (!session.user.isActive) return null;

  if (Date.now() - session.lastSeenAt.getTime() > 6 * 60 * 60 * 1000) {
    await prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  }

  const user = session.user;
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
    aiAccessUntil: user.aiAccessUntil ? user.aiAccessUntil.toISOString() : null,
    aiTrialStartedAt: user.aiTrialStartedAt ? user.aiTrialStartedAt.toISOString() : null,
    aiBlocked: user.aiBlocked,
    createdAt: user.createdAt.toISOString(),
    sessionId: session.id
  };
}

/** صفحه‌ی محافظت‌شده: کاربر تازه به /login می‌رود، ادمین به پنل. */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = next ? `/login?next=${encodeURIComponent(next)}` : "/login";
    redirect(target);
  }
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "ADMIN") redirect("/dashboard?forbidden=1");
  return user;
}

export async function clientMeta(): Promise<{ ip: string; userAgent: string }> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for") || "";
  return {
    ip: forwarded.split(",")[0].trim() || h.get("x-real-ip") || "",
    userAgent: h.get("user-agent") || ""
  };
}
