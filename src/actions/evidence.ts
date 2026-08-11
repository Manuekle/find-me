"use server";

// "Tengo información" — aporte ciudadano, siempre pasa por moderación.
// Anónimo permitido: pasa igual por moderación humana.

import { q, qOne } from "@/lib/db";
import { evidenceSchema } from "@/lib/validators";
import { moderateText } from "@/lib/moderation";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { notifyCaseStakeholders } from "@/lib/notifications";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import type { EvidenceRow } from "@/lib/types";

export type ActionResult = { ok: true; evidenceId: string } | { ok: false; error: string };

export async function aportarInformacion(input: {
  case_id: string;
  where_seen?: string | null;
  seen_at?: string | null;
  municipality?: string | null;
  description: string;
  reporter_name?: string | null;
  is_anonymous?: boolean;
  photo_url?: string | null;
}): Promise<ActionResult> {
  const parsed = evidenceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const v = parsed.data;

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  if (!rateLimit(`evidence:${ip}`, 10, 60 * 60 * 1000)) {
    return { ok: false, error: "Demasiados aportes desde esta conexión. Espera un momento." };
  }

  const c = await qOne<{ id: string; case_number: string }>("select id, case_number from cases where id = $1", [v.case_id]);
  if (!c) return { ok: false, error: "Caso no encontrado" };

  const moderation = moderateText(v.description + " " + (v.where_seen ?? ""));
  const photoUrl = v.photo_url && /^\/uploads\/\d{4}\/\d{2}\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(v.photo_url)
    ? v.photo_url
    : null;

  const rows = await q<EvidenceRow>(
    `insert into evidence (
       case_id, reporter_name, is_anonymous, where_seen, seen_at, municipality,
       description, photo_url, moderation_status, moderation_note
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,
       case when $9 then 'pending' else 'pending' end,
       case when $9 then 'Aporte con texto que requiere revisión' else null end)
     returning *`,
    [
      v.case_id,
      v.is_anonymous ? null : (v.reporter_name?.trim() || null),
      v.is_anonymous,
      v.where_seen ?? null,
      v.seen_at ?? null,
      v.municipality ?? null,
      v.description,
      photoUrl,
      !moderation.safe,
    ],
  );

  await audit({
    actorUserId: null,
    actorRole: null,
    action: "evidence.create",
    entity: "evidence",
    entityId: rows[0].id,
    after: { case_id: v.case_id, anonymous: v.is_anonymous, moderation: moderation.flags },
    ipHash,
  });

  return { ok: true, evidenceId: rows[0].id };
}

export async function aprobarEvidencia(input: { evidence_id: string; decision: "approved" | "rejected"; note?: string | null }) {
  const { requireRole } = await import("@/lib/auth");
  const { qOne: qo, q: qq } = await import("@/lib/db");
  const { evidenceModerationSchema } = await import("@/lib/validators");
  const user = await requireRole("MODERATOR");

  const parsed = evidenceModerationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };

  const ev = await qo<EvidenceRow & { case_number: string }>(
    `select e.*, c.case_number from evidence e join cases c on c.id = e.case_id where e.id = $1`,
    [parsed.data.evidence_id],
  );
  if (!ev) return { ok: false, error: "Aporte no encontrado" };

  await qq(
    `update evidence set moderation_status = $2, moderation_note = $3, moderated_by = $4, moderated_at = now()
     where id = $1`,
    [ev.id, parsed.data.decision, parsed.data.note ?? null, user.id],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "evidence.moderate",
    entity: "evidence",
    entityId: ev.id,
    before: { moderation_status: ev.moderation_status },
    after: { moderation_status: parsed.data.decision },
  });

  if (parsed.data.decision === "approved") {
    await notifyCaseStakeholders(ev.case_id, {
      kind: "evidence_added",
      title: "Nueva información sobre un caso",
      body: `Se recibió y verificó un aporte ciudadano sobre el caso ${ev.case_number}.`,
    });
  }
  return { ok: true };
}
