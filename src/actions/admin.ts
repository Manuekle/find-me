"use server";

// Panel de administración: verificación, moderación, emergencias,
// roles, QR y configuración. Autorización server-side en cada acción.

import { requireRole } from "@/lib/auth";
import { q, qOne } from "@/lib/db";
import {
  verifySchema,
  matchReviewSchema,
  emergencySchema,
  roleChangeSchema,
} from "@/lib/validators";
import { audit } from "@/lib/audit";
import { notifyCaseStakeholders, notifyUser } from "@/lib/notifications";
import { runMatchingForCase } from "@/server/matching";
import type { CaseRow, MatchRow, UserRow, EmergencyRow } from "@/lib/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Cambiar nivel de verificación (siempre hacia adelante). */
export async function cambiarVerificacion(input: {
  case_id: string;
  target: "COMMUNITY_REPORTED" | "PARTIALLY_VERIFIED" | "VERIFIED" | "RESOLVED";
  note?: string | null;
}): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  const parsed = verifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };

  const c = await qOne<CaseRow>("select * from cases where id = $1", [parsed.data.case_id]);
  if (!c) return { ok: false, error: "Caso no encontrado" };

  const order = ["UNVERIFIED", "COMMUNITY_REPORTED", "PARTIALLY_VERIFIED", "VERIFIED", "RESOLVED"];
  const cur = order.indexOf(c.verification_status);
  const next = order.indexOf(parsed.data.target);
  if (next <= cur) return { ok: false, error: "El nivel de verificación no puede retroceder" };

  await q("update cases set verification_status = $2 where id = $1", [c.id, parsed.data.target]);
  await q(
    `insert into verification_events (case_id, from_status, to_status, actor_user_id, actor_role, evidence_note)
     values ($1, $2, $3, $4, $5, $6)`,
    [c.id, c.verification_status, parsed.data.target, user.id, user.role, parsed.data.note ?? null],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "case.verify",
    entity: "case",
    entityId: c.id,
    before: { verification_status: c.verification_status },
    after: { verification_status: parsed.data.target },
  });
  await notifyCaseStakeholders(c.id, {
    kind: "verification_changed",
    title: "Verificación actualizada",
    body: `El nivel de verificación del caso ${c.case_number} cambió a ${parsed.data.target}.`,
  });
  return { ok: true };
}

/** Revisar posible coincidencia (decisión humana). */
export async function revisarCoincidencia(input: {
  match_id: string;
  decision: "confirmed" | "rejected";
  note?: string | null;
}): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  const parsed = matchReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };

  const m = await qOne<MatchRow>("select * from matches where id = $1", [parsed.data.match_id]);
  if (!m) return { ok: false, error: "Coincidencia no encontrada" };

  await q(
    `update matches set status = $2, reviewed_by = $3, reviewed_at = now(), reviewed_note = $4 where id = $1`,
    [m.id, parsed.data.decision, user.id, parsed.data.note ?? null],
  );

  const cases = await q<CaseRow>("select * from cases where id = any($1)", [[m.case_a_id, m.case_b_id]]);
  const cA = cases.find((c) => c.id === m.case_a_id);
  const cB = cases.find((c) => c.id === m.case_b_id);

  if (parsed.data.decision === "confirmed" && cA && cB) {
    // La IA NUNCA confirma: esto es decisión humana verificada.
    const missing = cA.type === "missing" ? cA : cB;
    const found = cA.type !== "missing" ? cA : cB;
    if (missing && found) {
      await q("update cases set status = 'found', verification_status = 'PARTIALLY_VERIFIED' where id = $1", [missing.id]);
      await q(
        `insert into verification_events (case_id, from_status, to_status, actor_user_id, actor_role, evidence_note)
         values ($1, $2, 'PARTIALLY_VERIFIED', $3, $4, $5)`,
        [missing.id, missing.verification_status, user.id, user.role, "Coincidencia confirmada por verificación humana"],
      );
      await notifyCaseStakeholders(missing.id, {
        kind: "case_updated",
        title: "Posible reencuentro",
        body: `Verificamos una coincidencia: hay una persona encontrada que podría ser quien buscan. Revisa el caso ${found.case_number}.`,
      });
    }
  }

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "match.review",
    entity: "match",
    entityId: m.id,
    before: { status: m.status },
    after: { status: parsed.data.decision, note: parsed.data.note ?? null },
  });
  return { ok: true };
}

export async function crearEmergencia(input: {
  name: string;
  kind: "terremoto" | "inundacion" | "deslizamiento" | "evento_masivo" | "incendio" | "otra";
  description?: string | null;
  affected_municipalities?: string[];
}): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  const parsed = emergencySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const v = parsed.data;

  const slugBase = v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const rows = await q<EmergencyRow>(
    `insert into emergencies (slug, name, kind, description, affected_municipalities, created_by)
     values ($1, $2, $3, $4, $5, $6) returning *`,
    [slug, v.name, v.kind, v.description ?? null, v.affected_municipalities, user.id],
  );

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "emergency.create",
    entity: "emergency",
    entityId: rows[0].id,
    after: { name: v.name, kind: v.kind },
  });
  return { ok: true };
}

export async function cerrarEmergencia(input: { emergency_id: string }): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  await q("update emergencies set status = 'closed', closed_at = now() where id = $1", [input.emergency_id]);
  await audit({
    actorUserId: user.id, actorRole: user.role,
    action: "emergency.close", entity: "emergency", entityId: input.emergency_id,
  });
  return { ok: true };
}

export async function cambiarRol(input: { user_id: string; role: "REPORTER" | "FAMILY" | "VERIFIED_HELPER" | "MODERATOR" }): Promise<ActionResult> {
  const user = await requireRole("ADMIN");
  const parsed = roleChangeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };
  if (parsed.data.user_id === user.id) return { ok: false, error: "No puedes cambiar tu propio rol" };

  const target = await qOne<UserRow>("select * from users where id = $1", [parsed.data.user_id]);
  if (!target) return { ok: false, error: "Usuario no encontrado" };

  await q("update users set role = $2 where id = $1", [target.id, parsed.data.role]);
  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "user.role_change",
    entity: "user",
    entityId: target.id,
    before: { role: target.role },
    after: { role: parsed.data.role },
  });
  await notifyUser({
    userId: target.id,
    kind: "system",
    title: "Tu rol cambió",
    body: `Ahora eres: ${parsed.data.role}.`,
  });
  return { ok: true };
}

export async function cambiarEstadoQr(input: { case_id: string; state: "suspended" | "revoked" | "active" }): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  const c = await qOne<CaseRow>("select * from cases where id = $1", [input.case_id]);
  if (!c) return { ok: false, error: "Caso no encontrado" };

  const before = await qOne<{ state: string }>("select state from qr_codes where case_id = $1 limit 1", [input.case_id]);
  if (!before) return { ok: false, error: "El caso no tiene QR" };

  await q("update qr_codes set state = $2 where case_id = $1", [input.case_id, input.state]);
  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "qr.state_change",
    entity: "qr",
    entityId: input.case_id,
    before: { state: before.state },
    after: { state: input.state },
  });
  return { ok: true };
}

/** Re-ejecuta matching sobre todos los casos abiertos. */
export async function relanzarMatchingGlobal(): Promise<ActionResult> {
  const user = await requireRole("MODERATOR");
  const cases = await q<CaseRow>(
    "select * from cases where deleted_at is null and status != 'closed'",
  );
  let total = 0;
  for (const c of cases) total += await runMatchingForCase(c, user);
  await audit({
    actorUserId: user.id, actorRole: user.role,
    action: "matching.global", entity: "case",
    after: { candidates: cases.length, created: total },
  });
  return { ok: true };
}

export async function guardarConfig(input: { key: string; value: Record<string, unknown> }): Promise<ActionResult> {
  const user = await requireRole("ADMIN");
  await q(
    `insert into settings (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [input.key, JSON.stringify(input.value)],
  );
  await audit({
    actorUserId: user.id, actorRole: user.role,
    action: "settings.update", entity: "settings", entityId: input.key as never,
    after: input.value,
  });
  return { ok: true };
}
