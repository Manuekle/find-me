// Serialización segura: separa PUBLIC / PRIVATE / HIGHLY_SENSITIVE.
// Nunca filtrar columnas privadas desde el servidor hacia el cliente
// sin pasar por estas funciones.

import type { CaseRow, PublicCaseView, UserRow, PhotoRow } from "./types";
import { isAdmin, isModerator } from "./auth";
import { qOne } from "./db";
import type { Role } from "./constants";

const PRIVATE_FIELDS = [
  "reporter_phone",
  "reporter_user_id",
] as const;

export function stripPrivate(c: CaseRow): Omit<CaseRow, (typeof PRIVATE_FIELDS)[number]> {
  const out = { ...c } as Record<string, unknown>;
  for (const f of PRIVATE_FIELDS) delete out[f];
  return out as Omit<CaseRow, (typeof PRIVATE_FIELDS)[number]>;
}

/** Vista pública: lo único que se expone sin autenticación. */
export function toPublicView(
  c: CaseRow,
  photos: { url: string; is_public?: boolean }[] = [],
): PublicCaseView {
  const isMinorHidden = c.is_minor;
  return {
    id: c.id,
    case_number: c.case_number,
    type: c.type,
    status: c.status,
    verification_status: c.verification_status,
    person_name: c.person_name,
    person_alias: c.person_alias,
    approx_age: c.approx_age,
    is_minor: c.is_minor,
    physical_description: c.physical_description,
    clothing: c.clothing,
    municipality: c.municipality,
    department: c.department,
    // Menores: ocultar descripción de ubicación en vista pública
    last_seen_location: isMinorHidden ? null : c.last_seen_location,
    last_contact_at: c.last_contact_at,
    official_entity: c.official_verified ? c.official_entity : null,
    official_verified: c.official_verified,
    emergency_id: c.emergency_id,
    created_at: c.created_at,
    photos: photos.filter((p) => p.is_public).map((p) => ({ url: p.url })),
  };
}

/** ¿Puede el usuario ver los contactos privados de un caso? */
export async function canViewPrivate(user: UserRow, caseId: string): Promise<boolean> {
  if (isModerator(user)) return true;
  const c = await qOne<CaseRow>("select reporter_user_id from cases where id = $1", [caseId]);
  if (!c) return false;
  if (c.reporter_user_id === user.id) return true;
  const fam = await qOne(
    "select 1 from case_family where case_id = $1 and user_id = $2",
    [caseId, user.id],
  );
  return Boolean(fam);
}

/** ¿Puede el usuario gestionar (editar/cerrar) un caso? */
export async function canManageCase(user: UserRow, c: Pick<CaseRow, "id" | "reporter_user_id">): Promise<boolean> {
  if (isModerator(user)) return true;
  if (c.reporter_user_id === user.id) return true;
  const fam = await qOne(
    "select 1 from case_family where case_id = $1 and user_id = $2",
    [c.id, user.id],
  );
  return Boolean(fam);
}

export function roleLabel(role: Role): string {
  return {
    PUBLIC: "Público",
    REPORTER: "Reporter",
    FAMILY: "Familia",
    VERIFIED_HELPER: "Verificador",
    MODERATOR: "Moderador",
    ADMIN: "Administrador",
  }[role];
}
