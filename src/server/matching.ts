// Ejecución de matching con acceso a datos (envuelve el motor puro).

import { q, qOne } from "@/lib/db";
import { matchScore, isCandidate, MATCH_THRESHOLD, type MatchInput } from "@/lib/matching";
import type { CaseRow, MatchRow } from "@/lib/types";
import { notifyCaseStakeholders } from "@/lib/notifications";
import { audit } from "@/lib/audit";

function toInput(c: CaseRow): MatchInput {
  return {
    person_name: c.person_name,
    person_alias: c.person_alias,
    approx_age: c.approx_age,
    municipality: c.municipality,
    department: c.department,
    last_seen_location: c.last_seen_location,
    last_contact_at: c.last_contact_at,
    physical_description: c.physical_description,
    clothing: c.clothing,
  };
}

/** Busca coincidencias entre un caso nuevo/actualizado y casos complementarios. */
export async function runMatchingForCase(caseRow: CaseRow, actor?: { id: string } | null): Promise<number> {
  // Solo empareja "buscando" ↔ "encontrada/localizada". Nunca dos del mismo lado.
  const complementTypes =
    caseRow.type === "missing" ? ["found", "localized_no_contact"] : ["missing"];

  const candidates = await q<CaseRow>(
    `select * from cases
     where id != $1 and deleted_at is null
       and type = any($2)
       and (status != 'closed' or status is null)
       and public_share = true
     order by created_at desc limit 200`,
    [caseRow.id, complementTypes],
  );

  let created = 0;
  for (const other of candidates) {
    const r = matchScore(toInput(caseRow), toInput(other));
    if (!isCandidate(r)) continue;

    const exists = await qOne<MatchRow>(
      `select 1 as id from matches
       where (case_a_id = $1 and case_b_id = $2) or (case_a_id = $2 and case_b_id = $1)`,
      [caseRow.id, other.id],
    );
    if (exists) continue;

    await q(
      `insert into matches (case_a_id, case_b_id, score, reasons, status, created_by)
       values ($1, $2, $3, $4, 'pending', $5)`,
      [
        caseRow.id,
        other.id,
        r.score,
        JSON.stringify(r.reasons),
        actor?.id ?? null,
      ],
    );
    created += 1;
  }

  if (created > 0) {
    // Avisa a ambos lados SIN datos sensibles completos
    const otherSideLabel = caseRow.type === "missing" ? "persona encontrada" : "persona buscada";
    await notifyCaseStakeholders(caseRow.id, {
      kind: "possible_match",
      title: "Posible coincidencia",
      body: `Se detectó una posible coincidencia con una ${otherSideLabel}. Requiere verificación humana. Revisa el caso ${caseRow.case_number}.`,
    });
  }

  await audit({
    actorUserId: actor?.id ?? null,
    action: "matching.run",
    entity: "case",
    entityId: caseRow.id,
    after: { created },
  });

  return created;
}

export async function getPendingMatches(limit = 100): Promise<MatchRow[]> {
  return q<MatchRow>(
    `select * from matches where status = 'pending' order by score desc limit $1`,
    [limit],
  );
}

export async function getMatchesForCase(caseId: string): Promise<MatchRow[]> {
  return q<MatchRow>(
    `select * from matches where case_a_id = $1 or case_b_id = $1 order by score desc`,
    [caseId],
  );
}

export const MATCH_MIN_SCORE = MATCH_THRESHOLD;
