import Link from "next/link";
import { adminMatches } from "@/server/admin";
import { MatchReviewForm } from "@/components/AdminForms";
import { EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCoincidenciasPage() {
  const matches = await adminMatches();

  return (
    <div>
      <h2 className="text-xl font-extrabold mb-2">Coincidencias</h2>
      <p className="text-sm text-ink-soft mb-4">
        La IA propone posibles coincidencias y NUNCA confirma identidad. La decisión es humana y queda auditada.
      </p>
      {matches.length === 0 && <EmptyState title="Sin coincidencias pendientes" />}
      <div className="space-y-3">
        {matches.map((m) => (
          <div key={m.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                Posible coincidencia — <span className="text-primary">{m.score}%</span>
              </p>
              <p className="text-sm text-ink-soft">{formatDate(m.created_at)}</p>
            </div>
            <p className="mt-1 text-sm">
              <Link href={`/admin/casos/${m.case_a_id}`} className="text-info underline underline-offset-2">{m.a}</Link>
              {" ↔ "}
              <Link href={`/admin/casos/${m.case_b_id}`} className="text-info underline underline-offset-2">{m.b}</Link>
            </p>
            <p className="text-sm text-ink-soft mt-1">{JSON.stringify(m.reasons).slice(1, -1).replaceAll('"', "")}</p>
            <p className="notice mt-3 text-sm">Requiere verificación humana. Revisa ambos casos antes de decidir.</p>
            <MatchReviewForm matchId={m.id} a={m.a} b={m.b} score={m.score} />
          </div>
        ))}
      </div>
    </div>
  );
}
