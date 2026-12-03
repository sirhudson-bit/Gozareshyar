/**
 * ساخت یک حساب بازرسی موقت برای بررسی UI/UX؛ در پایان حذف می‌شود.
 * رمز فقط از آرگومان خط فرمان خوانده می‌شود و چاپ نمی‌شود.
 */
import { PrismaClient } from "@prisma/client";
import { webcrypto } from "node:crypto";

const prisma = new PrismaClient();
const PHONE = "09129990011";
const PASSWORD = process.argv[2] || "";
const ITER = 60000;

async function hashPassword(password: string): Promise<string> {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const key = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await webcrypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: ITER, hash: "SHA-256" },
    key,
    256
  );
  const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(new Uint8Array(bits))}`;
}

async function main() {
  if (!PASSWORD) {
    console.log("usage: tsx scripts/temp-audit-user.ts <password>");
    return;
  }
  const passwordHash = await hashPassword(PASSWORD);
  const user = await prisma.user.upsert({
    where: { phone: PHONE },
    create: {
      phone: PHONE,
      name: "بازرس رابط",
      role: "ADMIN",
      passwordHash,
      phoneVerifiedAt: new Date(),
      aiAccessUntil: new Date(Date.now() + 30 * 86400000)
    },
    update: { passwordHash, role: "ADMIN", isActive: true }
  });
  console.log("audit user ready:", user.phone, user.role, "| id:", user.id);
}

main().finally(() => prisma.$disconnect());
