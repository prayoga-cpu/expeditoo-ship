import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { decryptField, encryptField, isFieldCryptoConfigured } from "../field-crypto";

const key = () => randomBytes(32).toString("base64");

describe("field-crypto (bank_details_spec.md §3)", () => {
  it("round-trips a value, accents included", () => {
    const k = key();
    const stored = encryptField("FR76 3000 6000 0112 3456 7890 189 — Dupont é", k);
    expect(decryptField(stored, k)).toBe("FR76 3000 6000 0112 3456 7890 189 — Dupont é");
  });

  it("never stores the plain text, and never twice the same bytes", () => {
    const k = key();
    const a = encryptField("FR7630006000011234567890189", k);
    const b = encryptField("FR7630006000011234567890189", k);
    expect(a).not.toContain("FR76");
    expect(a).not.toBe(b);
  });

  it("refuses to read with another key", () => {
    const stored = encryptField("secret", key());
    expect(() => decryptField(stored, key())).toThrow();
  });

  it("refuses a value that was altered", () => {
    const k = key();
    const [nonce, tag, body] = encryptField("secret", k).split(".");
    const flipped = Buffer.from(body, "base64");
    flipped[0] ^= 1;
    expect(() => decryptField([nonce, tag, flipped.toString("base64")].join("."), k)).toThrow();
  });

  it("refuses a malformed value", () => {
    expect(() => decryptField("not-a-ciphertext", key())).toThrow();
  });

  it("is configured only by a key of exactly 32 bytes", () => {
    expect(isFieldCryptoConfigured(key())).toBe(true);
    expect(isFieldCryptoConfigured(randomBytes(16).toString("base64"))).toBe(false);
    expect(isFieldCryptoConfigured("")).toBe(false);
    expect(isFieldCryptoConfigured(undefined)).toBe(false);
  });

  it("will not encrypt without a key", () => {
    expect(() => encryptField("x", "")).toThrow(/BANK_DATA_KEY/);
  });
});
