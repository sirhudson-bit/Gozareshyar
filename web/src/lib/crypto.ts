
import crypto from "node:crypto";

export function appSecret(): string {
  const secret = process.env.APP_SECRET || "";
  if (secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_SECRET must be set to a random string of at least 32 characters");
    }
    return "dev-only-insecure-secret-change-me";
  }
  return secret;
}

export function hmac(value: string, scope = "v1"): string {
  return crypto.createHmac("sha256", appSecret()).update(`${scope}:${value}`).digest("base64");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** کد OTP شش‌رقمی، با بازه‌ی امن ۱۰۰۰۰۰..۹۹۹۹۹۹ */
export function randomOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** مقایسه‌ی ثابت‌زمان تا طول رشته از پاسخ لو نرود */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) {
    // still burn a comparison so timing does not reveal length
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

const CIPHER = "aes-256-gcm";

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  const key = crypto.createHash("sha256").update(appSecret()).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(CIPHER, key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), enc.toString("base64")].join(".");
}

export function decryptSecret(payload: string): string {
  if (!payload) return "";
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return "";
  try {
    const key = crypto.createHash("sha256").update(appSecret()).digest();
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const data = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv(CIPHER, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}
