"use server";

import { requireUser } from "@/lib/auth";
import { q, qOne } from "@/lib/db";
import { reportCaseSchema, updateCaseSchema, closeCaseSchema } from "@/lib/validators";
import { newCaseNumber, newQrToken, hashToken, tokenPrefix } from "@/lib/ids";
import { encryptToken } from "@/lib/token-cipher";
import { audit } from "@/lib/audit";
import { notifyCaseStakeholders } from "@/lib/notifications";
import { runMatchingForCase } from "@/server/matching";
import { moderateText } from "@/lib/moderation";
import { canManageCase } from "@/lib/safe";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import type { CaseRow, UserRow } from "@/lib/types";

export type ActionResult = { ok: true; caseNumber?: string; caseId?: string } | { ok: false; error: string };

async function ipHash(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return ip ? createHash("sha256").update(ip).digest("hex").slice(0, 24) : null;
}

function flagIfRisk(...texts: (string | null | undefined)[]): boolean {
  return texts.some((t) => t && moderateText(t).flags.length > 0);
}

export async function crearCaso(input: {
  type: "missing" | "found" | "safe";
  person_name: string;
  person_alias?: string | null;
  approx_age?: number | null;
  sex?: "F" | "M" | "O" | "";
  is_minor?: boolean;
  physical_description?: string | null;
  clothing?: string | null;
  additional_info?: string | null;
  municipality: string;
  department: string;
  last_seen_location?: string | null;
  last_contact_at?: string | null;
  reporter_name: string;
  reporter_phone?: string | null;
  reporter_relation?: string | null;
  official_case_number?: string | null;
  official_entity?: string | null;
  emergency_id?: string | null;
  public_share?: boolean;
  photos_public?: boolean;
  photo_urls?: string[];
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = reportCaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const v = parsed.data;

  const caseNumber = newCaseNumber();
  const token = newQrToken();
  const moderated = flagIfRisk(v.additional_info, v.physical_description, v.clothing, v.last_seen_location);

  const cases = await q<CaseRow>(
    `insert into cases (
       case_number, type, status, verification_status,
       person_name, person_alias, approx_age, sex, is_minor,
       physical_description, clothing, additional_info,
       municipality, department, last_seen_location, last_contact_at,
       reporter_user_id, reporter_name, reporter_phone, reporter_relation,
       official_case_number, official_entity,
       emergency_id, public_share, photos_public, moderation_flag
     ) values (
       $1,$2,
       case when $2 = 'found' then 'found' when $2 = 'safe' then 'safe' else 'searching' end,
       'UNVERIFIED',
       $3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,
       $15,$16,$17,$18,$19,$20,$21,$22,$23,$24
     ) returning *`,
    [
      caseNumber, v.type,
      v.person_name, v.person_alias ?? null, v.approx_age ?? null, v.sex ?? "", v.is_minor,
      v.physical_description ?? null, v.clothing ?? null, v.additional_info ?? null,
      v.municipality, v.department, v.last_seen_location ?? null, v.last_contact_at ?? null,
      user.id, v.reporter_name, v.reporter_phone ?? null, v.reporter_relation ?? null,
      v.official_case_number ?? null, v.official_entity ?? null,
      v.emergency_id ?? null, v.public_share, v.photos_public, moderated,
    ],
  );
  const c = cases[0];
  const photoUrls = (input.photo_urls ?? []).slice(0, 3);

  // Fotos (subidas previamente por la acción subirImagen → URLs validadas)
  for (const url of photoUrls) {
    if (!/^\/uploads\/\d{4}\/\d{2}\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(url)) continue;
    await q("insert into photos (case_id, url, kind, is_public) values ($1, $2, 'person', $3)", [
      c.id, url, v.photos_public,
    ]);
  }

  // Contacto primario (PRIVADO — nunca se expone públicamente)
  await q(
    `insert into case_contacts (case_id, contact_name, phone, relationship, is_primary)
     values ($1, $2, $3, $4, true)`,
    [c.id, v.reporter_name, v.reporter_phone ?? null, v.reporter_relation ?? null],
  );

  // QR seguro: solo hash + cifrado del token en DB
  await q(
    `insert into qr_codes (case_id, token_hash, token_cipher, token_prefix, created_by)
     values ($1, $2, $3, $4, $5)`,
    [c.id, hashToken(token), encryptToken(token), tokenPrefix(token), user.id],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "case.create",
    entity: "case",
    entityId: c.id,
    after: {
      case_number: c.case_number,
      type: c.type,
      is_minor: c.is_minor,
      moderated,
    },
    ipHash: await ipHash(),
  });

  if (c.type === "found") {
    await runMatchingForCase(c, user);
  }

  return { ok: true, caseNumber: c.case_number, caseId: c.id };
}

export async function actualizarCaso(input: {
  case_id: string;
  person_alias?: string | null;
  approx_age?: number | null;
  physical_description?: string | null;
  clothing?: string | null;
  additional_info?: string | null;
  last_seen_location?: string | null;
  last_contact_at?: string | null;
  public_share?: boolean;
  photos_public?: boolean;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateCaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const before = await qOne<CaseRow>("select * from cases where id = $1", [parsed.data.case_id]);
  if (!before) return { ok: false, error: "Caso no encontrado" };
  if (!(await canManageCase(user, before))) return { ok: false, error: "Sin permisos sobre este caso" };

  const v = parsed.data;
  const moderated = before.moderation_flag || flagIfRisk(v.additional_info, v.physical_description);

  const after = await qOne<CaseRow>(
    `update cases set
       person_alias = coalesce($2, person_alias),
       approx_age = coalesce($3, approx_age),
       physical_description = coalesce($4, physical_description),
       clothing = coalesce($5, clothing),
       additional_info = coalesce($6, additional_info),
       last_seen_location = coalesce($7, last_seen_location),
       last_contact_at = coalesce($8, last_contact_at),
       public_share = coalesce($9, public_share),
       photos_public = coalesce($10, photos_public),
       moderation_flag = $11
     where id = $1 returning *`,
    [
      v.case_id,
      v.person_alias ?? before.person_alias,
      v.approx_age ?? before.approx_age,
      v.physical_description ?? before.physical_description,
      v.clothing ?? before.clothing,
      v.additional_info ?? before.additional_info,
      v.last_seen_location ?? before.last_seen_location,
      v.last_contact_at ?? before.last_contact_at,
      v.public_share ?? before.public_share,
      v.photos_public ?? before.photos_public,
      moderated,
    ],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "case.update",
    entity: "case",
    entityId: v.case_id,
    before: { status: before.status, verification_status: before.verification_status },
    after: { status: after?.status },
    ipHash: await ipHash(),
  });

  await notifyCaseStakeholders(v.case_id, {
    kind: "case_updated",
    title: "Caso actualizado",
    body: `El caso ${before.case_number} recibió una actualización.`,
  });

  if (before.status !== "found" && after?.status === "found") {
    await runMatchingForCase(after, user);
  }
  return { ok: true };
}

export async function cerrarCaso(input: { case_id: string; outcome: string; note?: string | null }): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = closeCaseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const before = await qOne<CaseRow>("select * from cases where id = $1", [parsed.data.case_id]);
  if (!before) return { ok: false, error: "Caso no encontrado" };
  if (!(await canManageCase(user, before))) return { ok: false, error: "Sin permisos sobre este caso" };

  await q(
    `update cases set status = 'closed', closed_at = now(), verification_status = 'RESOLVED'
     where id = $1`,
    [parsed.data.case_id],
  );

  await q(
    `insert into verification_events (case_id, from_status, to_status, actor_user_id, actor_role, evidence_note)
     values ($1, $2, 'RESOLVED', $3, $4, $5)`,
    [parsed.data.case_id, before.verification_status, user.id, user.role, `Cierre: ${parsed.data.outcome}. ${parsed.data.note ?? ""}`],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "case.close",
    entity: "case",
    entityId: parsed.data.case_id,
    before: { status: before.status },
    after: { status: "closed", outcome: parsed.data.outcome },
    ipHash: await ipHash(),
  });

  await notifyCaseStakeholders(parsed.data.case_id, {
    kind: "case_closed",
    title: "Caso cerrado",
    body: `El caso ${before.case_number} fue cerrado. ¡Gracias por usar Encuentra!`,
  });

  return { ok: true };
}

/** Estado del QR por caso (para UI). */
export async function getCaseQrState(caseId: string): Promise<{ state: string; prefix: string } | null> {
  const user = await requireUser();
  const c = await qOne<CaseRow>("select * from cases where id = $1", [caseId]);
  if (!c || !(await canManageCase(user, c))) return null;
  const qr = await qOne<{ state: string; token_prefix: string }>(
    "select state, token_prefix from qr_codes where case_id = $1 limit 1",
    [caseId],
  );
  return qr ? { state: qr.state, prefix: qr.token_prefix } : null;
}
