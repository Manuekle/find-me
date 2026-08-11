import type { Role, CaseType, CaseStatus, VerificationStatus, QrState } from "./constants";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  phone_private: string | null;
  role: Role;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CaseRow {
  id: string;
  case_number: string;
  type: CaseType;
  status: CaseStatus;
  verification_status: VerificationStatus;
  person_name: string;
  person_alias: string | null;
  approx_age: number | null;
  sex: "F" | "M" | "O" | "" | null;
  is_minor: boolean;
  physical_description: string | null;
  clothing: string | null;
  additional_info: string | null;
  municipality: string;
  department: string;
  last_seen_location: string | null;
  last_contact_at: string | null;
  reporter_user_id: string | null;
  reporter_name: string;
  reporter_phone: string | null;
  reporter_relation: string | null;
  official_case_number: string | null;
  official_entity: string | null;
  official_verified: boolean;
  emergency_id: string | null;
  public_share: boolean;
  photos_public: boolean;
  moderation_flag: boolean;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PhotoRow {
  id: string;
  case_id: string;
  url: string;
  kind: "person" | "evidence";
  is_public: boolean;
  created_at: string;
}

export interface ContactRow {
  id: string;
  case_id: string;
  contact_name: string;
  phone: string | null;
  relationship: string | null;
  is_primary: boolean;
  created_at: string;
}

export interface EvidenceRow {
  id: string;
  case_id: string;
  reporter_user_id: string | null;
  reporter_name: string | null;
  is_anonymous: boolean;
  where_seen: string | null;
  seen_at: string | null;
  municipality: string | null;
  description: string;
  photo_url: string | null;
  moderation_status: "pending" | "approved" | "rejected";
  moderation_note: string | null;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
}

export interface QrRow {
  id: string;
  case_id: string;
  token_hash: string;
  token_cipher: string | null;
  token_prefix: string;
  state: QrState;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ScanRow {
  id: string;
  qr_id: string | null;
  case_id: string | null;
  token_prefix: string;
  result: string;
  approximate_city: string | null;
  ip_hash: string | null;
  created_at: string;
}

export interface MatchRow {
  id: string;
  case_a_id: string;
  case_b_id: string;
  score: number;
  reasons: unknown[];
  status: "pending" | "confirmed" | "rejected";
  reviewed_by: string | null;
  reviewed_at: string | null;
  reviewed_note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface EmergencyRow {
  id: string;
  slug: string;
  name: string;
  kind: string;
  description: string | null;
  affected_municipalities: string[];
  status: "active" | "closed";
  starts_at: string;
  closed_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  case_id: string | null;
  kind: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface AuditRow {
  id: string;
  actor_user_id: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  before: unknown;
  after: unknown;
  ip_hash: string | null;
  created_at: string;
}

export interface VerificationEventRow {
  id: string;
  case_id: string;
  from_status: string;
  to_status: string;
  actor_user_id: string | null;
  actor_role: string;
  evidence_note: string | null;
  created_at: string;
}

export interface FamilyRow {
  id: string;
  case_id: string;
  user_id: string;
  added_by: string | null;
  notify: boolean;
  created_at: string;
}

/** Vista pública de un caso: nunca incluye contactos ni teléfonos. */
export interface PublicCaseView {
  id: string;
  case_number: string;
  type: CaseType;
  status: CaseStatus;
  verification_status: VerificationStatus;
  person_name: string;
  person_alias: string | null;
  approx_age: number | null;
  is_minor: boolean;
  physical_description: string | null;
  clothing: string | null;
  municipality: string;
  department: string;
  last_seen_location: string | null;
  last_contact_at: string | null;
  official_entity: string | null;
  official_verified: boolean;
  emergency_id: string | null;
  created_at: string;
  photos: { url: string }[];
}
