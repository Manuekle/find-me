// Almacenamiento de imágenes: validación de magic bytes + tamaño.
// Producción (Vercel): Blob store con BLOB_READ_WRITE_TOKEN.
// Local/dev: disco (public/uploads) cuando no hay token.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const MAGIC: Record<string, { ext: string; mime: string }> = {
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  png: { ext: "png", mime: "image/png" },
  webp: { ext: "webp", mime: "image/webp" },
};

/** Valida magic bytes reales (no confía en el MIME del cliente). */
export function sniffImage(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return MAGIC.jpeg;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return MAGIC.png;
  if (buf.slice(0, 4).toString("ascii") === "RIFF" && buf.slice(8, 12).toString("ascii") === "WEBP") {
    return MAGIC.webp;
  }
  return null;
}

export async function storeUpload(buf: Buffer): Promise<string> {
  if (buf.length > MAX_UPLOAD_BYTES) throw new Error("Imagen demasiado grande (máx 5 MB)");
  const info = sniffImage(buf);
  if (!info) throw new Error("Formato no permitido (solo JPG, PNG, WEBP)");

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { url } = await put(`fotos/${Date.now()}-${randomBytes(6).toString("hex")}.${info.ext}`, buf, {
      access: "public",
      contentType: info.mime,
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return url;
  }

  const now = new Date();
  const dir = join(process.cwd(), "public", "uploads", String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"));
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.${info.ext}`;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), buf);

  const rel = `/uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${name}`;
  return rel;
}
