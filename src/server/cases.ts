// Capa de datos de casos + consultas públicas con serialización segura.

import { q, qOne } from "@/lib/db";
import type { CaseRow, PhotoRow, ContactRow, QrRow, EmergencyRow, EvidenceRow, MatchRow, UserRow } from "@/lib/types";
import { toPublicView, canViewPrivate, canManageCase } from "@/lib/safe";
import { decryptToken } from "@/lib/token-cipher";
import { isModerator } from "@/lib/auth";

export async function getCaseByNumber(num: string): Promise<CaseRow | null> {
  return qOne<CaseRow>(
    "select * from cases where case_number = $1 and deleted_at is null",
    [num],
  );
}

export async function getCaseById(id: string): Promise<CaseRow | null> {
  return qOne<CaseRow>("select * from cases where id = $1 and deleted_at is null", [id]);
}

export async function getPhotos(caseId: string): Promise<PhotoRow[]> {
  return q<PhotoRow>("select * from photos where case_id = $1 order by created_at asc", [caseId]);
}

export async function getContacts(caseId: string): Promise<ContactRow[]> {
  return q<ContactRow>("select * from case_contacts where case_id = $1 order by is_primary desc", [caseId]);
}

export interface SearchFilters {
  q?: string;
  municipality?: string;
  department?: string;
  status?: string;
  verification?: string;
  type?: string;
}

/** Búsqueda pública: solo casos compartidos públicamente, campos seguros. */
export async function searchPublicCases(f: SearchFilters): Promise<CaseRow[]> {
  const conds: string[] = ["public_share = true", "deleted_at is null", "status != 'closed'"];
  const params: unknown[] = [];
  const where = (c: string, p: unknown) => {
    params.push(p);
    conds.push(c.replace("$p", `$${params.length}`));
  };

  if (f.q) where("lower(person_name) like '%' || lower($p) || '%'", f.q.trim().slice(0, 120));
  if (f.municipality) where("municipality ilike $p", f.municipality.trim().slice(0, 120));
  if (f.department) where("department = $p", f.department);
  if (f.status) where("status = $p", f.status);
  if (f.verification) where("verification_status = $p", f.verification);
  if (f.type) where("type = $p", f.type);

  return q<CaseRow>(
    `select * from cases where ${conds.join(" and ")} order by created_at desc limit 50`,
    params,
  );
}

export interface PublicCaseDetail {
  view: ReturnType<typeof toPublicView>;
  photos: { url: string }[];
  contactsVisible: boolean;
}

/** Caso público por número + datos privados solo si autorizado. */
export async function publicCaseDetail(num: string, user: UserRow | null): Promise<PublicCaseDetail | null> {
  const c = await getCaseByNumber(num);
  if (!c || !c.public_share) return null;

  const photos = await getPhotos(c.id);
  let view = toPublicView(c, photos);

  if (user && (await canViewPrivate(user, c.id))) {
    // El dueño/familia/moderador puede ver el caso completo (teléfonos NO van a la vista pública)
    const contacts = await getContacts(c.id);
    return {
      view,
      photos: photos.map((p) => ({ url: p.url })),
      contactsVisible: true,
    };
  }
  return { view, photos: photos.filter((p) => p.is_public).map((p) => ({ url: p.url })), contactsVisible: false };
}

/** QR descifrado SOLO para quien gestiona el caso. */
export async function qrTokenForCase(caseId: string, user: UserRow): Promise<string | null> {
  const c = await getCaseById(caseId);
  if (!c || !(await canManageCase(user, c))) return null;
  const qr = await qOne<QrRow>("select * from qr_codes where case_id = $1 limit 1", [caseId]);
  if (!qr?.token_cipher) return null;
  return decryptToken(qr.token_cipher);
}

export async function getEmergency(id: string): Promise<EmergencyRow | null> {
  return qOne<EmergencyRow>("select * from emergencies where id = $1", [id]);
}

export async function listActiveEmergencies(): Promise<EmergencyRow[]> {
  return q<EmergencyRow>("select * from emergencies where status = 'active' order by starts_at desc");
}

export async function listCasesForEmergency(id: string): Promise<CaseRow[]> {
  return q<CaseRow>(
    "select * from cases where emergency_id = $1 and deleted_at is null order by created_at desc",
    [id],
  );
}

export async function getEvidenceForCase(caseId: string): Promise<EvidenceRow[]> {
  return q<EvidenceRow>(
    "select * from evidence where case_id = $1 and moderation_status = 'approved' order by created_at desc",
    [caseId],
  );
}

export interface HomeStats {
  active_cases: number;
  found: number;
  safe: number;
  verified: number;
  emergencies: number;
}

export async function homeStats(): Promise<HomeStats> {
  const r = await qOne<{
    active_cases: string; found: string; safe: string; verified: string; emergencies: string;
  }>(
    `select
       (select count(*) from cases where deleted_at is null and status in ('searching','localized_no_contact'))::text as active_cases,
       (select count(*) from cases where deleted_at is null and status in ('found','safe','closed'))::text as found,
       (select count(*) from cases where deleted_at is null and status = 'safe')::text as safe,
       (select count(*) from cases where deleted_at is null and verification_status in ('VERIFIED','RESOLVED'))::text as verified,
       (select count(*) from emergencies where status = 'active')::text as emergencies`,
  );
  if (!r) return { active_cases: 0, found: 0, safe: 0, verified: 0, emergencies: 0 };
  return {
    active_cases: Number(r.active_cases),
    found: Number(r.found),
    safe: Number(r.safe),
    verified: Number(r.verified),
    emergencies: Number(r.emergencies),
  };
}

export async function recentPublicCases(limit = 6): Promise<CaseRow[]> {
  return q<CaseRow>(
    `select * from cases where public_share = true and deleted_at is null and status != 'closed'
     order by created_at desc limit $1`,
    [limit],
  );
}
