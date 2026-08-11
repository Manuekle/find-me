"use server";

import { requireUser } from "@/lib/auth";
import { storeUpload } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { audit } from "@/lib/audit";

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

export async function subirImagen(formData: FormData): Promise<UploadResult> {
  const user = await requireUser();

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`upload:${ip}`, 20, 60 * 60 * 1000)) {
    return { ok: false, error: "Demasiadas subidas. Espera un momento." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Archivo requerido" };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "Imagen demasiado grande (máx 5 MB)" };

  const buf = Buffer.from(await file.arrayBuffer());
  let url: string;
  try {
    url = await storeUpload(buf);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "upload.image",
    entity: "photo",
    after: { url },
  });
  return { ok: true, url };
}
