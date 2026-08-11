import { z } from "zod";

const optionalStr = z.string().trim().optional().nullable();

export const registroSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido").max(120),
  email: z.string().trim().email("Correo inválido").max(254),
  password: z.string().min(10, "Mínimo 10 caracteres").max(200),
  phone: optionalStr,
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export const reportCaseSchema = z.object({
  type: z.enum(["missing", "found", "safe"]),
  person_name: z.string().trim().min(2, "Nombre completo requerido").max(200),
  person_alias: optionalStr,
  approx_age: z.coerce.number().int().min(0).max(120).optional().nullable(),
  sex: z.enum(["F", "M", "O", ""]).optional(),
  is_minor: z.boolean().default(false),
  physical_description: optionalStr,
  clothing: optionalStr,
  additional_info: optionalStr,
  municipality: z.string().trim().min(2, "Municipio requerido").max(120),
  department: z.string().trim().min(2, "Departamento requerido").max(120),
  last_seen_location: optionalStr,
  last_contact_at: z.string().datetime().optional().nullable(),
  reporter_name: z.string().trim().min(2).max(200),
  reporter_phone: optionalStr,
  reporter_relation: optionalStr,
  official_case_number: optionalStr,
  official_entity: optionalStr,
  emergency_id: optionalStr,
  public_share: z.boolean().default(true),
  photos_public: z.boolean().default(true),
}).superRefine((v, ctx) => {
  // Menores: exigir consentimiento explícito y datos mínimos de contacto
  if (v.is_minor) {
    if (!v.public_share) ctx.addIssue({ code: "custom", path: ["public_share"], message: "Caso de menor exige revisión humana" });
    if (!v.reporter_relation) ctx.addIssue({ code: "custom", path: ["reporter_relation"], message: "Indica tu relación con el menor" });
  }
});

export const evidenceSchema = z.object({
  case_id: z.string().uuid(),
  where_seen: optionalStr,
  seen_at: z.string().datetime().optional().nullable(),
  municipality: optionalStr,
  description: z.string().trim().min(5, "Describe lo que viste").max(2000),
  reporter_name: optionalStr,
  is_anonymous: z.boolean().default(false),
  photo_url: optionalStr,
});

export const salvoSchema = z.object({
  case_token: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{6,10}$/, "Código inválido"),
  person_name: z.string().trim().min(2).max(200),
  municipality: optionalStr,
  department: optionalStr,
});

export const emergencySchema = z.object({
  name: z.string().trim().min(3).max(200),
  kind: z.enum(["terremoto", "inundacion", "deslizamiento", "evento_masivo", "incendio", "otra"]),
  description: optionalStr,
  affected_municipalities: z.array(z.string().trim().min(2)).default([]),
});

export const verifySchema = z.object({
  case_id: z.string().uuid(),
  target: z.enum(["COMMUNITY_REPORTED", "PARTIALLY_VERIFIED", "VERIFIED", "RESOLVED"]),
  note: optionalStr,
});

export const matchReviewSchema = z.object({
  match_id: z.string().uuid(),
  decision: z.enum(["confirmed", "rejected"]),
  note: optionalStr,
});

export const evidenceModerationSchema = z.object({
  evidence_id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  note: optionalStr,
});

export const roleChangeSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["REPORTER", "FAMILY", "VERIFIED_HELPER", "MODERATOR"]),
});

export const closeCaseSchema = z.object({
  case_id: z.string().uuid(),
  outcome: z.enum(["reunited", "safe_contact", "closed_other"]),
  note: optionalStr,
});

export const updateCaseSchema = z.object({
  case_id: z.string().uuid(),
  person_alias: optionalStr,
  approx_age: z.coerce.number().int().min(0).max(120).optional().nullable(),
  physical_description: optionalStr,
  clothing: optionalStr,
  additional_info: optionalStr,
  last_seen_location: optionalStr,
  last_contact_at: z.string().datetime().optional().nullable(),
  public_share: z.boolean().optional(),
  photos_public: z.boolean().optional(),
});
