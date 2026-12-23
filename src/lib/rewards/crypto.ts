import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts bank details before they reach the database (AES-256-GCM), so a copy
 * of the database alone doesn't reveal them. The key lives only in the server's
 * environment: REWARDS_ENCRYPTION_KEY = 64 hex characters.
 */
function key(): Buffer | null {
  const raw = (process.env.REWARDS_ENCRYPTION_KEY || "").trim();
  return /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : null;
}
export const isEncryptionConfigured = () => key() !== null;

export type BankDetails = { accountName: string; accountNumber: string; ifsc: string; bankName: string };

export function encryptBankDetails(details: BankDetails): string {
  const k = key();
  if (!k) throw new Error("REWARDS_ENCRYPTION_KEY is not configured.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(details), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString("base64")).join(".");
}

export function decryptBankDetails(ciphertext: string): BankDetails | null {
  const k = key();
  if (!k) return null;
  try {
    const [iv, tag, body] = ciphertext.split(".").map((p) => Buffer.from(p, "base64"));
    const decipher = createDecipheriv("aes-256-gcm", k, iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8")) as BankDetails;
  } catch {
    return null; // wrong key or tampered data
  }
}
