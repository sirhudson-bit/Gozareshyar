import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { aiStatusFor } from "@/lib/ai";
import { getSettings, publicSettings } from "@/lib/settings";
import { ProfileClient } from "@/components/app/profile-client";
import { faDigits, datetimeFa } from "@/lib/fa";

export const dynamic = "force-dynamic";
export const metadata = { title: "پروفایل و امنیت" };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const [record, ai, settings] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id } }),
    aiStatusFor(user.id),
    getSettings()
  ]);
  const pub = publicSettings(settings);
  const sessions = await prisma.session.findMany({
    where: { userId: user.id },
    orderBy: { lastSeenAt: "desc" },
    take: 8
  });

  return (
    <div className="mx-auto max-w-3xl px-3 py-5 sm:px-5">
      <header className="mb-4">
        <p className="kicker">حساب</p>
        <h1 className="display-2 mt-0.5">پروفایل و امنیت</h1>
        <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
          شماره‌ی موبایل تأییدشده: <span className="ltr numeric font-semibold">{faDigits(user.phone)}</span> · عضویت: {datetimeFa(user.createdAt).split("—")[0]?.trim()}
        </p>
      </header>

      <ProfileClient
        user={{
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          hasPassword: Boolean(record?.passwordHash),
          aiAllowed: ai.allowed,
          aiReason: ai.reason,
          aiDaysLeft: ai.daysLeft,
          aiTrialDays: ai.trialDays,
          aiTrialEndsAt: ai.trialEndsAt
        }}
        donation={pub.donation}
        sessions={sessions.map((session: { id: string; userAgent: string; ip: string; lastSeenAt: Date }) => ({
          id: session.id,
          current: session.id === user.sessionId,
          ua: session.userAgent,
          ip: session.ip,
          lastSeenAt: session.lastSeenAt.toISOString()
        }))}
      />
    </div>
  );
}
