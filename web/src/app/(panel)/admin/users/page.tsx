import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { UsersClient } from "@/components/admin/users-client";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "کاربران" };

export default async function AdminUsersPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; page?: string; role?: string; state?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const query = (params.q || "").trim();
  const page = Math.max(1, Number(params.page || 1) || 1);
  const perPage = 20;

  const where: Prisma.UserWhereInput = {
    ...(query ? { OR: [{ phone: { contains: query } }, { name: { contains: query } }] } : {}),
    ...(params.role === "ADMIN" || params.role === "USER" ? { role: params.role } : {}),
    ...(params.state === "active" ? { isActive: true } : params.state === "suspended" ? { isActive: false } : {})
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        workspaces: { select: { updatedAt: true } },
        _count: { select: { sessions: true, smsLogs: true } }
      }
    })
  ]);

  return (
    <UsersClient
      total={total}
      page={page}
      perPage={perPage}
      query={query}
      role={params.role || ""}
      state={params.state || ""}
      users={users.map((user) => ({
        id: user.id,
        phone: user.phone,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
        lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
        aiAccessUntil: user.aiAccessUntil ? user.aiAccessUntil.toISOString() : null,
        aiBlocked: user.aiBlocked,
        hasPassword: Boolean(user.passwordHash),
        workspaceUpdatedAt: user.workspaces[0]?.updatedAt.toISOString() || null,
        sessions: user._count.sessions,
        smsCount: user._count.smsLogs
      }))}
    />
  );
}
