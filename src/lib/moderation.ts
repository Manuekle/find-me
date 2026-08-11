// Moderación heurística de texto. Pura y testeable.
// Detecta patrones de riesgo: PII, spam, señalamientos, enlaces.
// En producción puede delegar a un LLM, pero la decisión final
// siempre es humana (moderador).

import { normalizeText } from "./utils";

export type ModerationFlag =
  | "phone"
  | "identity_doc"
  | "email"
  | "address_like"
  | "exact_coordinates"
  | "insult"
  | "spam_repeat"
  | "spam_links"
  | "all_caps"
  | "shout_accusation";

export interface ModerationResult {
  flags: ModerationFlag[];
  safe: boolean; // safe = sin flags de riesgo
  reasons: string[];
}

const PHONE_RE = /(\+?57[\s-]?)?(3\d{2}|[16]\d{2})[\s-]?\d{3}[\s-]?\d{3,4}/;
const ID_DOC_RE = /\b\d{6,10}\b/;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const COORDS_RE = /-?\d{1,2}\.\d{3,},\s*-?\d{1,3}\.\d{3,}/;
const URL_RE = /(https?:\/\/|www\.)\S+/gi;
const ADDRESS_HINT = /\b(carrera|calle|diagonal|transversal|avenida|av\.|cra\.|cl\.|kra\.)\s*\d+/i;

const INSULTS = [
  "hijueputa", "hpta", "malparido", "gonorrea", "carechimba", "careverga",
  "verga", "puto", "puta", "marica", "hp ", "asesino", "violador", "ladrón",
  "ladron", "delincuente", "ratero",
];

export function moderateText(raw: string): ModerationResult {
  const text = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const flags: ModerationFlag[] = [];
  const reasons: string[] = [];

  if (PHONE_RE.test(text)) { flags.push("phone"); reasons.push("Contiene número de teléfono"); }
  if (ID_DOC_RE.test(text)) { flags.push("identity_doc"); reasons.push("Contiene documento de identidad"); }
  if (EMAIL_RE.test(text)) { flags.push("email"); reasons.push("Contiene correo electrónico"); }
  if (COORDS_RE.test(text)) { flags.push("exact_coordinates"); reasons.push("Contiene coordenadas exactas"); }
  if (ADDRESS_HINT.test(text)) { flags.push("address_like"); reasons.push("Posible dirección"); }
  if (URL_RE.test(text)) { flags.push("spam_links"); reasons.push("Contiene enlaces"); }

  const lowered = normalizeText(text);
  if (INSULTS.some((w) => lowered.includes(w))) { flags.push("insult"); reasons.push("Lenguaje ofensivo o señalamiento"); }

  const upperCount = (text.match(/[A-ZÁÉÍÓÚÑ]/g) ?? []).length;
  const letters = (text.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) ?? []).length;
  if (letters > 20 && upperCount / letters > 0.7) { flags.push("all_caps"); reasons.push("Texto en mayúsculas (posible grito)"); }

  if (/(.)\1{4,}/.test(text)) { flags.push("spam_repeat"); reasons.push("Caracteres repetidos (posible spam)"); }

  // Señalamientos directos tipo "él es el culpable"
  if (/(es el|fue el|culpable|responsable de|lo hizo)/i.test(text) && /(rob|secuestr|mat|abus)/i.test(text)) {
    flags.push("shout_accusation");
    reasons.push("Posible acusación no verificada");
  }

  return { flags: [...new Set(flags)], safe: flags.length === 0, reasons };
}

/** Contenido que debe ir directo a moderación obligatoria. */
export function requiresMandatoryReview(text: string): boolean {
  const r = moderateText(text);
  return !r.safe;
}
