import { q, qOne } from "@/lib/db";
import type { AuditRow, EvidenceRow, MatchRow, NotificationRow, UserRow, EmergencyRow } from "@/lib/types";

// Consultas del panel de administración (lectura; las mutaciones
// están en actions/admin.ts con autorización por rol).

export async function adminStats() {
  return qOne<{
    active: string; open: string; pending_matches: string; pending_evidence: string;
    flagged: string; users: string; scans: string;
  }>(
    `select
       (select count(*) from cases where deleted_at is null and status != 'closed')::text as active,
       (select count(*) from cases where deleted_at is null and status = 'searching')::text as open,
       (select count(*) from matches where status = 'pending')::text as pending_matches,
       (select count(*) from evidence where moderation_status = 'pending')::text as pending_evidence,
       (select count(*) from cases where moderation_flag)::text as flagged,
       (select count(*) from users where deleted_at is null)::text as users,
       (select count(*) from qr_scans)::text as scans`,
  );
}

export async function adminCases(limit = 50): Promise<CaseRowLite[]> {
  return q<CaseRowLite>(
    `select c.id, c.case_number, c.type, c.status, c.verification_status, c.person_name,
            c.municipality, c.department, c.is_minor, c.moderation_flag, c.created_at,
            c.reporter_user_id, u.email as reporter_email
     from cases c left join users u on u.id = c.reporter_user_id
     where c.deleted_at is null
     order by c.created_at desc limit $1`,
    [limit],
  );
}

export interface CaseRowLite {
  id: string;
  case_number: string;
  type: string;
  status: string;
  verification_status: string;
  person_name: string;
  municipality: string;
  department: string;
  is_minor: boolean;
  moderation_flag: boolean;
  created_at: string;
  reporter_user_id: string | null;
  reporter_email: string | null;
}

export async function adminEvidence(): Promise<EvidenceRow[]> {
  return q<EvidenceRow>(
    `select * from evidence where moderation_status = 'pending' order by created_at asc limit 100`,
  );
}

export async function adminMatches(): Promise<(MatchRow & { a: string; b: string })[]> {
  return q<MatchRow & { a: string; b: string }>(
    `select m.*, ca.person_name as a, cb.person_name as b
     from matches m
     join cases ca on ca.id = m.case_a_id
     join cases cb on cb.id = m.case_b_id
     where m.status = 'pending'
     order by m.score desc limit 100`,
  );
}

export async function adminUsers(): Promise<UserRow[]> {
  return q<UserRow>("select * from users where deleted_at is null order by created_at desc limit 200");
}

export async function adminAudit(limit = 200): Promise<AuditRow[]> {
  return q<AuditRow>("select * from audit_log order by created_at desc limit $1", [limit]);
}

export async function adminEmergencies(): Promise<(EmergencyRow & { case_count: string })[]> {
  return q<EmergencyRow & { case_count: string }>(
    `select e.*, (select count(*) from cases c where c.emergency_id = e.id and c.deleted_at is null)::text as case_count
     from emergencies e order by e.created_at desc`,
  );
}

export async function adminQrScans(limit = 100): Promise<ScanRowLite[]> {
  return q<ScanRowLite>(
    `select s.token_prefix, s.result, s.approximate_city, s.created_at,
            c.case_number, c.person_name
     from qr_scans s left join cases c on c.id = s.case_id
     order by s.created_at desc limit $1`,
    [limit],
  );
}

export interface ScanRowLite {
  token_prefix: string;
  result: string;
  approximate_city: string | null;
  created_at: string;
  case_number: string | null;
  person_name: string | null;
}

export async function myNotifications(userId: string): Promise<NotificationRow[]> {
  return q<NotificationRow>(
    "select * from notifications where user_id = $1 order by created_at desc limit 30",
    [userId],
  );
}

export async function myCases(userId: string): Promise<CaseRowLite[]> {
  return q<CaseRowLite>(
    `select c.id, c.case_number, c.type, c.status, c.verification_status, c.person_name,
            c.municipality, c.department, c.is_minor, c.moderation_flag, c.created_at,
            c.reporter_user_id, null as reporter_email
     from cases c
     where c.reporter_user_id = $1
        or c.id in (select case_id from case_family where user_id = $1)
     order by c.created_at desc`,
    [userId],
  );
}

export async function getSetting(key: string): Promise<{ value: Record<string, unknown> } | null> {
  return qOne<{ value: Record<string, unknown> }>("select value from settings where key = $1", [key]);
}
