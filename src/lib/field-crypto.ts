import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Authenticated encryption for the few values we keep that must be read back
 * in full by a person and by nobody else: a driver's IBAN and BIC
 * (bank_details_spec.md). AES-256-GCM, a fresh 12-byte nonce per value, the
 * result `nonce.tag.ciphertext` in base64 so it fits a text column.
 *
 * The key is `BANK_DATA_KEY`: 32 random bytes, base64 (`openssl rand -base64
 * 32`). It lives only in the host's environment. A database copy, a backup or
 * the anonymised dev mirror therefore carries ciphertext and no way to read it.
 */
const ALGORITHM = "aes-256-gcm";

function keyFrom(raw: string | undefined): Buffer | null {
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

/** True when a usable key is configured; callers fall back to last-4 only. */
export function isFieldCryptoConfigured(raw = process.env.BANK_DATA_KEY): boolean {
  return keyFrom(raw) !== null;
}

export function encryptField(plain: string, raw = process.env.BANK_DATA_KEY): string {
  const key = keyFrom(raw);
  if (!key) throw new Error("BANK_DATA_KEY is missing or is not 32 bytes of base64");
  const nonce = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, nonce);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [nonce, cipher.getAuthTag(), body].map((part) => part.toString("base64")).join(".");
}

export function decryptField(stored: string, raw = process.env.BANK_DATA_KEY): string {
  const key = keyFrom(raw);
  if (!key) throw new Error("BANK_DATA_KEY is missing or is not 32 bytes of base64");
  const [nonce, tag, body] = stored.split(".").map((part) => Buffer.from(part, "base64"));
  if (!nonce || !tag || !body) throw new Error("Malformed encrypted field");
  const decipher = createDecipheriv(ALGORITHM, key, nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}
