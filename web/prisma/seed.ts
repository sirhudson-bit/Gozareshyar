import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { normalizePhone } from "../src/lib/sms/melipayamak";

const prisma = new PrismaClient();

async function main() {
  const adminPhone = normalizePhone(process.env.SEED_ADMIN_PHONE || "09120000000");
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin12345";
  const adminName = process.env.SEED_ADMIN_NAME || "مدیر سامانه";

  if (!adminPhone) throw new Error("SEED_ADMIN_PHONE نامعتبر است");

  const existing = await prisma.user.findUnique({ where: { phone: adminPhone } });
  const passwordHash = await hashPassword(adminPassword);
  const user = existing
    ? await prisma.user.update({
        where: { phone: adminPhone },
        data: { role: "ADMIN", isActive: true, name: adminName, passwordHash }
      })
    : await prisma.user.create({
        data: {
          phone: adminPhone,
          name: adminName,
          role: "ADMIN",
          passwordHash,
          phoneVerifiedAt: new Date(),
          aiAccessUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        }
      });

  await prisma.workspace.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: { settings: {}, tasks: [], projects: [], rules: [], history: [] } },
    update: {}
  });

  console.log(`admin ready: ${user.phone} (${user.role})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
