import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * آماده‌سازی نهایی نصب تولید:
 *  1) حذف حساب‌های آزمایشی (اختیاری، با TEST_PHONES)
 *  2) اطمینان از نقش ADMIN برای شماره‌ی داده‌شده
 *  3) تنظیم پیش‌فرض‌های امن: پیامک خاموش، dev mode خاموش، هوش مصنوعی روشن، حمایت روشن
 *
 *   ADMIN_PHONE=0912xxxxxxx TEST_PHONES=0912aaaaaaa npx tsx prisma/prepare-production.ts
 */
async function main() {
  const testPhones = (process.env.TEST_PHONES || "").split(",").map((value) => value.trim()).filter(Boolean);
  for (const phone of testPhones) {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) continue;
    await prisma.user.delete({ where: { id: user.id } });
    console.log("deleted test user", phone);
  }

  const adminPhone = process.env.ADMIN_PHONE;
  if (adminPhone) {
    const admin = await prisma.user.update({ where: { phone: adminPhone }, data: { role: "ADMIN", isActive: true } });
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
