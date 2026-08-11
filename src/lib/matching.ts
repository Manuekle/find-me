// Motor de matching heurístico. PURO: sin DB, sin red — testeable.
// Regla crítica: la IA propone coincidencias, NUNCA declara identidad.

import { normalizeText } from "./utils";

export interface MatchInput {
  person_name: string;
  person_alias?: string | null;
  approx_age?: number | null;
  municipality?: string | null;
  department?: string | null;
  last_seen_location?: string | null;
  last_contact_at?: string | null;
  physical_description?: string | null;
  clothing?: string | null;
}

export interface MatchResult {
  score: number; // 0-100
  reasons: string[];
  requiresHumanVerification: true;
}

function tokenSet(s: string): Set<string> {
  return new Set(normalizeText(s).split(" ").filter((t) => t.length > 1));
}

/** Jaccard + subconjunto, ponderado por tamaño del nombre. 0-1 */
function nameSimilarity(a: string, b: string): number {
  const sa = tokenSet(a);
  const sb = tokenSet(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  const inter = [...sa].filter((t) => sb.has(t)).length;
  const union = new Set([...sa, ...sb]).size;
  const jaccard = inter / union;
  const containment = Math.min(inter / sa.size, inter / sb.size);
  // Nombres cortos (1 token) se benefician de containment
  return Math.min(1, jaccard * 0.6 + containment * 0.6);
}

function nameContainsAlias(name: string, alias: string | null | undefined): boolean {
  if (!alias) return false;
  const n = normalizeText(name);
  const a = normalizeText(alias);
  if (a.length < 3) return false;
  return n.includes(a) || a.includes(n);
}

export function matchScore(a: MatchInput, b: MatchInput): MatchResult {
  const reasons: string[] = [];
  let score = 0;

  // Nombre: hasta 40 pts
  const nameSim = nameSimilarity(a.person_name, b.person_name);
  if (nameSim >= 0.99) {
    score += 40;
    reasons.push("Nombres coinciden");
  } else if (nameSim >= 0.6) {
    score += 30;
    reasons.push("Nombres muy similares");
  } else if (nameSim >= 0.35) {
    score += 15;
    reasons.push("Nombres parcialmente similares");
  }

  // Alias: hasta 10 pts
  if (nameContainsAlias(a.person_name, b.person_alias) || nameContainsAlias(b.person_name, a.person_alias)) {
    score += 10;
    reasons.push("Coincide un alias");
  }

  // Municipio: hasta 20 pts (peso alto: mismo lugar)
  if (
    a.municipality &&
    b.municipality &&
    normalizeText(a.municipality) === normalizeText(b.municipality)
  ) {
    score += 20;
    reasons.push("Mismo municipio");
  } else if (a.department && b.department && a.department === b.department) {
    score += 8;
    reasons.push("Mismo departamento");
  }

  // Edad aproximada: hasta 15 pts
  if (a.approx_age != null && b.approx_age != null) {
    const diff = Math.abs(a.approx_age - b.approx_age);
    if (diff <= 2) { score += 15; reasons.push("Edad aproximada coincide"); }
    else if (diff <= 6) { score += 10; reasons.push("Edad aproximada cercana"); }
    else if (diff <= 12) { score += 4; reasons.push("Edad aproximada posible"); }
  }

  // Fecha del último contacto: hasta 10 pts
  if (a.last_contact_at && b.last_contact_at) {
    const diffDays = Math.abs(
      (new Date(a.last_contact_at).getTime() - new Date(b.last_contact_at).getTime()) / 86400000,
    );
    if (diffDays <= 3) { score += 10; reasons.push("Fechas de contacto muy cercanas"); }
    else if (diffDays <= 14) { score += 5; reasons.push("Fechas de contacto cercanas"); }
  }

  // Descripción: hasta 5 pts
  if (a.physical_description && b.physical_description) {
    const tokensA = tokenSet(a.physical_description);
    const tokensB = tokenSet(b.physical_description);
    const inter = [...tokensA].filter((t) => tokensB.has(t)).length;
    if (inter >= 3) { score += 5; reasons.push("Descripción física similar"); }
  }

  return { score: Math.min(100, score), reasons, requiresHumanVerification: true };
}

/** Un par es candidato a coincidencia cuando supera el umbral. */
export const MATCH_THRESHOLD = 55;

export function isCandidate(r: MatchResult): boolean {
  return r.score >= MATCH_THRESHOLD;
}
