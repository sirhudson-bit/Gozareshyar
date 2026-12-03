import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { getSettings, smsPasswordConfigured } from "@/lib/settings";
import { SettingsClient } from "@/components/admin/settings-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "تنظیمات" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();

  const recentSms = await prisma.smsLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 });

  return (
    <SettingsClient
      settings={{
        siteName: settings.siteName,
        siteTagline: settings.siteTagline,
        supportPhone: settings.supportPhone,
        smsEnabled: settings.smsEnabled,
        smsTransport: settings.smsTransport,
        smsUsername: settings.smsUsername,
        smsFrom: settings.smsFrom,
        smsBaseUrl: settings.smsBaseUrl,
        smsBodyId: settings.smsBodyId,
        smsDevMode: settings.smsDevMode,
        passwordConfigured: smsPasswordConfigured(settings),
        aiEnabled: settings.aiEnabled,
        aiUrl: settings.aiUrl,
        aiModel: settings.aiModel,
        aiTrialDays: settings.aiTrialDays,
        aiKeyConfigured: Boolean(settings.aiKeyEnc),
        donationEnabled: settings.donationEnabled,
        donationTitle: settings.donationTitle,
        donationText: settings.donationText,
        donationUrl: settings.donationUrl,
        donationCardNumber: settings.donationCardNumber,
        donationCardHolder: settings.donationCardHolder,
        donationQuickAmounts: settings.donationQuickAmounts,
        otpTtlSeconds: settings.otpTtlSeconds,
        broadcastEnabled: settings.broadcastEnabled
      }}
      recentSms={recentSms.map((log) => ({
        id: log.id,
        phone: log.phone,
        kind: log.kind,
        status: log.status,
        transport: log.transport,
        error: log.error,
        createdAt: log.createdAt.toISOString()
      }))}
    />
  );
}
