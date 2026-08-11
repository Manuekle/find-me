import { q } from "@/lib/db";
import type { VerificationEventRow } from "@/lib/types";
import { VerifyBadge } from "@/components/VerifyBadge";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminVerificacionesPage() {
  const events = await q<VerificationEventRow & { case_number: string; person_name: string }>(
    `select v.*, c.case_number, c.person_name
     from verification_events v join cases c on c.id = v.case_id
     order by v.created_at desc limit 200`,
  );

  return (
    <div>
      <h2 className="text-xl font-extrabold mb-4">Verificaciones</h2>
      {events.length === 0 && <EmptyState title="Sin eventos de verificación" />}
      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft border-b-2 border-line bg-paper-2">
              <th className="py-2 px-3">Caso</th>
              <th className="py-2 px-3">Persona</th>
              <th className="py-2 px-3">Cambio</th>
              <th className="py-2 px-3">Actor</th>
              <th className="py-2 px-3">Cuándo</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-line">
                <td className="py-2 px-3 font-mono">{e.case_number}</td>
                <td className="py-2 px-3">{e.person_name}</td>
                <td className="py-2 px-3 flex gap-1.5">
                  <VerifyBadge status={e.from_status as never} /> → <VerifyBadge status={e.to_status as never} />
                </td>
                <td className="py-2 px-3">{e.actor_role}</td>
                <td className="py-2 px-3">{formatDateTime(e.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
