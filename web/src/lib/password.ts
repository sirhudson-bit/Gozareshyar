
export const PBKDF2_ITERATIONS = 60000;

export type PasswordCheck = { ok: true } | { ok: false; message: string };

export const PASSWORD_RULE_TEXT = "رمز باید حداقل ۸ نویسه باشد و دست‌کم یک حرف و یک عدد داشته باشد.";

export function validatePassword(password: string): PasswordCheck {
  const value = String(password || "");
  if (value.length < 8) return { ok: false, message: "رمز باید حداقل ۸ نویسه باشد." };
  if (value.length > 100) return { ok: false, message: "رمز نمی‌تواند بیش از ۱۰۰ نویسه باشد." };
  if (!/[a-zA-Zآ-ی]/.test(value)) return { ok: false, message: "رمز باید دست‌کم یک حرف داشته باشد." };
  if (!/[0-9۰-۹]/.test(value)) return { ok: false, message: "رمز باید دست‌کم یک عدد داشته باشد." };
  return { ok: true };
}

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

function fromBase64(value: string): Uint8Array {
  return new Uint8Array(Buffer.from(value, "base64"));
}

/** هش رمز با PBKDF2-SHA256 بدون وابستگی بومی (bcrypt زودی windows/edge دردسر دارد) */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [scheme, iterationsRaw, saltRaw, hashRaw] = stored.split("$");
  if (scheme !== "pbkdf2" || !saltRaw || !hashRaw) return false;
  const iterations = Number(iterationsRaw) || PBKDF2_ITERATIONS;
  const salt = fromBase64(saltRaw);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations, hash: "SHA-256" },
    key,
    256
  );
  const expected = fromBase64(hashRaw);
  const actual = new Uint8Array(bits);
  if (expected.length !== actual.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected[i] ^ actual[i];
  return diff === 0;
}
