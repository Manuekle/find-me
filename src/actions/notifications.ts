"use server";

import { requireUser } from "@/lib/auth";
import { q, qOne } from "@/lib/db";
import { canManageCase } from "@/lib/safe";
import { audit } from "@/lib/audit";
import type { CaseRow } from "@/lib/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function marcarNotificacionLeida(input: { notification_id: string }): Promise<ActionResult> {
  const user = await requireUser();
  await q(
    "update notifications set read_at = now() where id = $1 and user_id = $2",
    [input.notification_id, user.id],
  );
  return { ok: true };
}

/** Vincular mi cuenta como familia autorizada de un caso (requiere código del caso). */
export async function vincularComoFamilia(input: { case_token: string }): Promise<ActionResult> {
  const user = await requireUser();
  if (!/^[0-9A-HJKMNP-TV-Z]{6,10}$/.test(input.case_token)) {
    return { ok: false, error: "Código inválido" };
  }

  const qr = await qOne<{ case_id: string }>(
    "select case_id from qr_codes where token_hash = $1",
    [await import("@/lib/ids").then((m) => m.hashToken(input.case_token))],
  );
  if (!qr) return { ok: false, error: "Código no encontrado" };

  const c = await qOne<CaseRow>("select * from cases where id = $1", [qr.case_id]);
  if (!c) return { ok: false, error: "Caso no encontrado" };
  if (!(await canManageCase(user, c))) return { ok: false, error: "No autorizado" };

  await q(
    `insert into case_family (case_id, user_id, added_by) values ($1, $2, $2)
     on conflict (case_id, user_id) do nothing`,
    [c.id, user.id],
  );
  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "case.family_link",
    entity: "case",
    entityId: c.id,
  });
  return { ok: true };
}
