import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

export function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function decodeBase32(input: string): Buffer {
  const normalized = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of normalized) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  return encodeBase32(crypto.randomBytes(20));
}

export function buildOtpAuthUri(params: {
  accountName: string;
  secret: string;
  issuer?: string;
}): string {
  const issuer = params.issuer ?? "CAPABL";
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountName)}`;
  return `otpauth://totp/${label}?secret=${encodeURIComponent(params.secret)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

export function computeTotpStep(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
}

export function generateTotpCode(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  const high = Math.floor(step / 0x100000000);
  const low = step >>> 0;
  counter.writeUInt32BE(high, 0);
  counter.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return otp.toString().padStart(TOTP_DIGITS, "0");
}

export interface TotpVerificationResult {
  valid: boolean;
  step?: number;
  reason?: "invalid_format" | "mismatch" | "replayed_code";
}

export function verifyTotpCode(params: {
  secretBase32: string;
  code: string;
  lastUsedStep?: number | null;
  nowMs?: number;
  window?: number;
}): TotpVerificationResult {
  const normalized = params.code.replace(/[\s-]+/g, "");
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false, reason: "invalid_format" };
  }

  const currentStep = computeTotpStep(params.nowMs);
  const window = params.window ?? 1;
  const candidateBuf = Buffer.from(normalized, "utf8");

  for (let delta = -window; delta <= window; delta++) {
    const step = currentStep + delta;
    if (step < 0) continue;

    const expectedBuf = Buffer.from(
      generateTotpCode(params.secretBase32, step),
      "utf8"
    );

    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      if (
        typeof params.lastUsedStep === "number" &&
        step <= params.lastUsedStep
      ) {
        return { valid: false, step, reason: "replayed_code" };
      }
      return { valid: true, step };
    }
  }

  return { valid: false, reason: "mismatch" };
}

const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function normalizeBackupCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashBackupCode(code: string): string {
  return crypto
    .createHash("sha256")
    .update(normalizeBackupCode(code), "utf8")
    .digest("hex");
}

export function generateBackupCodes(count = 8): {
  plaintextCodes: string[];
  hashedCodes: string[];
} {
  const plaintextCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i++) {
    let raw = "";
    for (let j = 0; j < 8; j++) {
      raw += BACKUP_ALPHABET[crypto.randomInt(0, BACKUP_ALPHABET.length)];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    plaintextCodes.push(formatted);
    hashedCodes.push(hashBackupCode(formatted));
  }

  return { plaintextCodes, hashedCodes };
}

export function consumeBackupCode(
  code: string,
  storedHashes: unknown
): { valid: boolean; remainingHashes: string[] } {
  const hashes = Array.isArray(storedHashes)
    ? storedHashes.filter((item): item is string => typeof item === "string")
    : [];

  const normalized = normalizeBackupCode(code);
  if (normalized.length < 6 || hashes.length === 0) {
    return { valid: false, remainingHashes: hashes };
  }

  const candidateHash = Buffer.from(hashBackupCode(normalized), "utf8");
  let matchedIndex = -1;

  for (let i = 0; i < hashes.length; i++) {
    const existingBuf = Buffer.from(hashes[i], "utf8");
    if (
      existingBuf.length === candidateHash.length &&
      crypto.timingSafeEqual(existingBuf, candidateHash)
    ) {
      matchedIndex = i;
      break;
    }
  }

  if (matchedIndex === -1) {
    return { valid: false, remainingHashes: hashes };
  }

  return {
    valid: true,
    remainingHashes: hashes.filter((_, idx) => idx !== matchedIndex),
  };
}
