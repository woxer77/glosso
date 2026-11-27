import crypto from "crypto";

export const PERSONAL_API_KEY_PREFIX = "gls_";
export const PERSONAL_API_KEY_BYTE_LENGTH = 32;
const PERSONAL_API_KEY_MIN_SECRET_LENGTH = 16;
const PERSONAL_API_KEY_VISIBLE_EDGE_CHARS = 4;
const PERSONAL_API_KEY_SECRET_PATTERN = /^[A-Za-z0-9_-]+$/;

export interface GeneratedKeyArtifacts {
  rawKey: string;
  hash: string;
  prefix: string;
}

export function hashPersonalApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim(), "utf8").digest("hex");
}

export function isPersonalApiKeyFormat(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed.startsWith(PERSONAL_API_KEY_PREFIX)) {
    return false;
  }

  const secretPart = trimmed.slice(PERSONAL_API_KEY_PREFIX.length);
  return (
    secretPart.length >= PERSONAL_API_KEY_MIN_SECRET_LENGTH &&
    PERSONAL_API_KEY_SECRET_PATTERN.test(secretPart)
  );
}

function formatMaskedPrefix(secretPart: string): string {
  const start = secretPart.slice(0, PERSONAL_API_KEY_VISIBLE_EDGE_CHARS);
  const end = secretPart.slice(-PERSONAL_API_KEY_VISIBLE_EDGE_CHARS);
  return `${PERSONAL_API_KEY_PREFIX}${start}...${end}`;
}

export function generatePersonalApiKey(): GeneratedKeyArtifacts {
  const secretPart = crypto
    .randomBytes(PERSONAL_API_KEY_BYTE_LENGTH)
    .toString("base64url");
  const rawKey = `${PERSONAL_API_KEY_PREFIX}${secretPart}`;

  return {
    rawKey,
    hash: hashPersonalApiKey(rawKey),
    prefix: formatMaskedPrefix(secretPart),
  };
}
