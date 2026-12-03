import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const patch = {
    smsEnabled: true,
    smsDevMode: true,
    donationEnabled: true,
    donationTitle: "برای من قهوه بخر",
    donationText: "گزارش‌یار رایگان است و رایگان می‌ماند. اگر برایت مفید بود، با یک قهوه از ادامه‌ی توسعه‌اش حمایت کن.",
    donationCardNumber: "6037991234567890",
    donationCardHolder: "مدیر گزارش‌یار",
    donationQuickAmounts: "50000,100000,200000",
    supportPhone: "09120000000",
    siteName: "گزارش‌یار",
    siteTagline: "تسک‌ها را بریز، گزارش تمیز تحویل بگیر.",
    aiTrialDays: 3
  };
  const existing = await prisma.setting.findUnique({ where: { key: "app" } });
  const merged = { ...((existing?.value as Record<string, unknown>) || {}), ...patch };
  await prisma.setting.upsert({
    where: { key: "app" },
    create: { key: "app", value: merged as object },
    update: { value: merged as object }
  });
  console.log("settings seeded:", Object.keys(merged).length, "keys");
}

main().finally(() => prisma.$disconnect());
