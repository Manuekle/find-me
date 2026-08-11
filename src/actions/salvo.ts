"use server";

// MODO "ESTOY A SALVO" — extremadamente rápido, SIN login.
// Seguridad: requiere el código QR del caso + nombre que coincida
// (impide marcar casos ajenos a ciegas). Rate-limited por IP.

import { q, qOne } from "@/lib/db";
import { salvoSchema } from "@/lib/validators";
import { resolveQrToken } from "@/lib/qr";
import { normalizeText } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { notifyCaseStakeholders } from "@/lib/notifications";
import { audit } from "@/lib/audit";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import type { CaseRow } from "@/lib/types";

export type ActionResult = { ok: true; caseNumber: string } | { ok: false; error: string };

export async function marcarEstoySalvo(input: {
  case_token: string;
  person_name: string;
  municipality?: string | null;
  department?: string | null;
}): Promise<ActionResult> {
  const parsed = salvoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Código o nombre inválido" };
  const v = parsed.data;

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  if (!rateLimit(`salvo:${ip}`, 20, 60 * 60 * 1000)) {
    return { ok: false, error: "Demasiadas solicitudes. Espera un momento." };
  }

  const res = await resolveQrToken(v.case_token);
  if (!res.ok) return { ok: false, error: "Código no válido o QR inactivo" };

  const c = await qOne<CaseRow>("select * from cases where id = $1", [res.caseId]);
  if (!c) return { ok: false, error: "Caso no encontrado" };

  // Verificación de nombre para evitar falsos positivos
  const nameOk =
    normalizeText(c.person_name).includes(normalizeText(v.person_name)) ||
    normalizeText(v.person_name).includes(normalizeText(c.person_name)) ||
    (c.person_alias ? normalizeText(c.person_alias).includes(normalizeText(v.person_name)) : false);

  if (!nameOk) {
    await audit({ actorUserId: null, actorRole: null, action: "salvo.name_mismatch", entity: "case", entityId: c.id, ipHash });
    return { ok: false, error: "El nombre no coincide con el caso. Si necesitas ayuda, contacta a un moderador." };
  }

  await q(
    `update cases set status = 'safe' where id = $1`,
    [c.id],
  );

  // El QR sigue válido; el estado del caso cambia (sin reimprimir)
  await q(
    `insert into qr_scans (qr_id, case_id, token_prefix, result, ip_hash)
     select id, $2, token_prefix, 'ok', $3 from qr_codes where case_id = $2 limit 1`,
    [res.qrId, c.id, ipHash],
  );

  await audit({
    actorUserId: null,
    actorRole: null,
    action: "case.mark_safe",
    entity: "case",
    entityId: c.id,
    before: { status: c.status },
    after: { status: "safe", location: v.municipality ?? null },
    ipHash,
  });

  await notifyCaseStakeholders(c.id, {
    kind: "case_safe",
    title: "¡Está a salvo!",
    body: `Indicaron que ${c.person_name.split(" ")[0]} está bien${v.municipality ? ` en ${v.municipality}` : ""}.`,
  });

  return { ok: true, caseNumber: c.case_number };
}
