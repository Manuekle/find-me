import { createCipheriv, createDecipheriv, createHash } from "node:crypto";

// Cifrado del token QR en repositorio: AES-256-GCM, clave derivada de AUTH_SECRET.
// Permite reimprimir el QR sin guardar el token en claro.

function key(): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET no configurada");
  return createHash("sha256").update(secret).digest();
}

export function encryptToken(token: string): string {
  const iv = require("node:crypto").randomBytes(12) as Buffer;
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${enc.toString("base64")}`;
}

export function decryptToken(blob: string): string | null {
  try {
    const [ivB64, tagB64, encB64] = blob.split(".");
    const iv = Buffer.from(ivB64, "base64");
    const tag = Buffer.from(tagB64, "base64");
    const enc = Buffer.from(encB64, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
