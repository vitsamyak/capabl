import crypto from "node:crypto";

const PREFIX = "enc:v1:";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function resolveEncryptionKey(): Buffer {
  const configured = process.env.ENCRYPTION_KEY?.trim();

  if (!configured) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "ENCRYPTION_KEY must be configured in production for OAuth and 2FA secret encryption."
      );
    }
    const devSeed =
      process.env.AUTH_SECRET?.trim() || "capabl-dev-insecure-encryption-key";
    return crypto.createHash("sha256").update(devSeed, "utf8").digest();
  }

  if (/^[0-9a-fA-F]{64}$/.test(configured)) {
    return Buffer.from(configured, "hex");
  }

  try {
    const base64Buf = Buffer.from(configured, "base64");
    if (base64Buf.length === KEY_BYTES) {
      return base64Buf;
    }
  } catch {
    // Fall through to deterministic SHA-256 derivation
  }

  return crypto.createHash("sha256").update(configured, "utf8").digest();
}

export function isEncryptedSecret(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(PREFIX);
}

export function encryptSecret(plaintext: string): string {
  if (isEncryptedSecret(plaintext)) {
    return plaintext;
  }

  const key = resolveEncryptionKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${ciphertext.toString("base64url")}`;
}

export function decryptSecret(payload: string): string {
  if (!isEncryptedSecret(payload)) {
    return payload;
  }

  const parts = payload.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted secret payload.");
  }

  const [ivB64, tagB64, ctB64] = parts;
  const key = resolveEncryptionKey();
  const iv = Buffer.from(ivB64, "base64url");
  const tag = Buffer.from(tagB64, "base64url");
  const ciphertext = Buffer.from(ctB64, "base64url");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
