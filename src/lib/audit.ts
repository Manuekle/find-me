import { q } from "./db";
import type { Role } from "./constants";

export interface AuditInput {
  actorUserId?: string | null;
  actorRole?: Role | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ipHash?: string | null;
}

/** Registro append-only (trigger en DB bloquea UPDATE/DELETE). */
export async function audit(input: AuditInput): Promise<void> {
  await q(
    `insert into audit_log (actor_user_id, actor_role, action, entity, entity_id, before, after, ip_hash)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      input.actorUserId ?? null,
      input.actorRole ?? null,
      input.action,
      input.entity,
      input.entityId ?? null,
      input.before != null ? JSON.stringify(input.before) : null,
      input.after != null ? JSON.stringify(input.after) : null,
      input.ipHash ?? null,
    ],
  );
}
