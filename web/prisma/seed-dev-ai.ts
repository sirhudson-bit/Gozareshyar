import { PrismaClient } from "@prisma/client";
import { encryptSecret } from "../src/lib/crypto";
import { getSettings, saveSettings } from "../src/lib/settings";

const prisma = new PrismaClient();

async function main() {
  const before = await getSettings();
  await saveSettings({
    aiEnabled: true,
    aiUrl: "http://127.0.0.1:4111/v1",
    aiModel: "mock-model",
    aiKeyEnc: encryptSecret("test-key"),
    aiTrialDays: 3,
    smsEnabled: true,
    smsDevMode: true
  });
  const after = await getSettings();
  console.log("ai url:", after.aiUrl, "| key set:", Boolean(after.aiKeyEnc), "| trial:", after.aiTrialDays);
  console.log("donation:", after.donationTitle);
  void before;
}

main().finally(() => prisma.$disconnect());
