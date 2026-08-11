import { createHash, randomBytes } from "node:crypto";

// Crockford base32 sin caracteres ambiguos (I, L, O, U)
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function randomCode(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** Ej: CASE-2026-8F42K */
export function newCaseNumber(now: Date = new Date()): string {
  return `CASE-${now.getFullYear()}-${randomCode(5)}`;
}

/** Token opaco para QR. 8 caracteres, sin información personal. */
export function newQrToken(): string {
  return randomCode(8);
}

/** El token NUNCA se guarda en claro: solo hash (sha256). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function tokenPrefix(token: string): string {
  return token.slice(0, 4);
}

export function isValidTokenFormat(token: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]{6,10}$/.test(token);
}
