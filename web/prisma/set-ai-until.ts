import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const phone = process.argv[2] || "09121112233";
  const days = Number(process.argv[3] ?? -1);
  const until = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await prisma.user.update({ where: { phone }, data: { aiAccessUntil: until } });
  console.log(`aiAccessUntil for ${phone} => ${until.toISOString()}`);
}

main().finally(() => prisma.$disconnect());
