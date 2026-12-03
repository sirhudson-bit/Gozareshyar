import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** پاک‌سازی داده‌ی تست و آماده‌سازی تنظیمات برای تحویل نهایی. */
async function main() {
  const testPhones = ["09121112233"];
  for (const phone of testPhones) {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) continue;
    await prisma.user.delete({ where: { id: user.id } });
    console.log("deleted test user", phone);
  }

  const admin = await prisma.user.findUnique({ where: { phone: "09120000000" } });
  if (admin) {
    await prisma.user.update({
      where: { id: admin.id },
      data: { role: "ADMIN", isActive: true, name: admin.name || "مدیر سامانه" }
    });
    console.log("admin confirmed:", admin.phone);
  }

  const existing = await prisma.setting.findUnique({ where: { key: "app" } });
  const current = (existing?.value as Record<string, unknown>) || {};
  const merged = {
    ...current,
    smsEnabled: false,
    smsDevMode: false,
    aiEnabled: true,
    donationEnabled: true,
    donationTitle: "برای من قهوه بخر",
    donationText:
      "گزارش‌یار رایگان است و رایگان می‌ماند. اگر برایت مفید بود، با یک قهوه از ادامه‌ی توسعه‌اش حمایت کن.",
    aiTrialDays: 3
  };
  await prisma.setting.upsert({
    where: { key: "app" },
    create: { key: "app", value: merged as object },
    update: { value: merged as object }
  });
  console.log("settings normalized");
}

main().finally(() => prisma.$disconnect());
