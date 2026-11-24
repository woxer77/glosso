import crypto from "crypto";
import { env } from "./env";

/**
 * Derives a 32-byte (256-bit) Buffer from the encryption key.
 * If the key is a 64-character hex string, it is decoded from hex.
 * Otherwise, SHA-256 hash is computed to guarantee a 32-byte key buffer.
 */
function getKeyBuffer(customKey?: string): Buffer {
  const rawKey = customKey || process.env.ENCRYPTION_KEY || env.ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error("ENCRYPTION_KEY is required for encryption/decryption");
  }

  const isHex64 = /^[0-9a-fA-F]{64}$/.test(rawKey);
  if (isHex64) {
    return Buffer.from(rawKey, "hex");
  }

  return crypto.createHash("sha256").update(rawKey).digest();
}

/**
 * Encrypts plain text using AES-256-GCM.
 * Output format: `iv:authTag:encryptedData` (all hex encoded).
 */
export function encrypt(text: string, customKey?: string): string {
  if (!text) {
    return "";
  }

  const keyBuffer = getKeyBuffer(customKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBuffer, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts a ciphertext string in `iv:authTag:encryptedData` format using AES-256-GCM.
 */
export function decrypt(cipherText: string, customKey?: string): string {
  if (!cipherText) {
    return "";
  }

  const parts = cipherText.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid cipher text format. Expected iv:authTag:encryptedData");
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const keyBuffer = getKeyBuffer(customKey);
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  const decipher = crypto.createDecipheriv("aes-256-gcm", keyBuffer, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
