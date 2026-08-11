export const ROLES = ["PUBLIC", "REPORTER", "FAMILY", "VERIFIED_HELPER", "MODERATOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_RANK: Record<Role, number> = {
  PUBLIC: 0,
  REPORTER: 1,
  FAMILY: 1,
  VERIFIED_HELPER: 2,
  MODERATOR: 3,
  ADMIN: 4,
};

export const CASE_TYPES = ["missing", "found", "safe", "information"] as const;
export type CaseType = (typeof CASE_TYPES)[number];

export const CASE_STATUS = ["searching", "found", "localized_no_contact", "safe", "closed"] as const;
export type CaseStatus = (typeof CASE_STATUS)[number];

export const VERIFICATION_STATUS = [
  "UNVERIFIED",
  "COMMUNITY_REPORTED",
  "PARTIALLY_VERIFIED",
  "VERIFIED",
  "RESOLVED",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS)[number];

export const QR_STATES = ["active", "suspended", "revoked", "expired"] as const;
export type QrState = (typeof QR_STATES)[number];

export const EMERGENCY_KINDS = [
  "terremoto",
  "inundacion",
  "deslizamiento",
  "evento_masivo",
  "incendio",
  "otra",
] as const;
export type EmergencyKind = (typeof EMERGENCY_KINDS)[number];

export const STATUS_LABEL: Record<CaseStatus, string> = {
  searching: "Buscando",
  found: "Persona encontrada",
  localized_no_contact: "Localizada, sin contacto con familiares",
  safe: "Estoy bien",
  closed: "Caso cerrado",
};

export const TYPE_LABEL: Record<CaseType, string> = {
  missing: "Buscando a una persona",
  found: "Persona encontrada",
  safe: "Persona a salvo",
  information: "Información",
};

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  UNVERIFIED: "Sin verificar",
  COMMUNITY_REPORTED: "Reporte comunitario",
  PARTIALLY_VERIFIED: "Parcialmente verificado",
  VERIFIED: "Verificado",
  RESOLVED: "Resuelto",
};

export const EMERGENCY_KIND_LABEL: Record<EmergencyKind, string> = {
  terremoto: "Terremoto",
  inundacion: "Inundación",
  deslizamiento: "Deslizamiento",
  evento_masivo: "Evento masivo",
  incendio: "Incendio",
  otra: "Otra emergencia",
};

export const OFFICIAL_LINKS = [
  { name: "Fiscalía General de la Nación", href: "https://www.fiscalia.gov.co" },
  { name: "Policía Nacional de Colombia", href: "https://www.policia.gov.co" },
  { name: "Instituto Nacional de Medicina Legal", href: "https://www.medicinalegal.gov.co" },
];

export const RND_NOTICE =
  "Esta plataforma es independiente y no reemplaza los mecanismos oficiales de reporte de personas desaparecidas.";

export const MINOR_NOTICE =
  "Caso de persona menor de edad. Por su protección, se oculta información sensible. Reporte además ante las autoridades competentes.";
