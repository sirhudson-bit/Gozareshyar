import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { SmsClient } from "@/components/admin/sms-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "پیامک و لاگ" };

export default async function AdminSmsPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string; page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1) || 1);
  const perPage = 30;
  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.kind ? { kind: params.kind } : {})
  };

  const [total, logs, settings] = await Promise.all([
    prisma.smsLog.count({ where }),
    prisma.smsLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage }),
    getSettings()
  ]);

  const otpCount = await prisma.otpCode.count({ where: { consumedAt: null, expiresAt: { gt: new Date() } } });

  return (
    <SmsClient
      total={total}
      page={page}
      perPage={perPage}
      status={params.status || ""}
      kind={params.kind || ""}
      activeOtps={otpCount}
      broadcastEnabled={settings.broadcastEnabled}
      smsEnabled={settings.smsEnabled}
      logs={logs.map((log) => ({
        id: log.id,
        phone: log.phone,
        text: log.text,
        kind: log.kind,
        status: log.status,
        transport: log.transport,
        providerId: log.providerId,
        error: log.error,
        createdAt: log.createdAt.toISOString()
      }))}
    />
  );
}
