import Link from "next/link";
import { adminCases } from "@/server/admin";
import { VerifyBadge } from "@/components/VerifyBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCasosPage() {
  const cases = await adminCases(100);

  return (
    <div>
      <h2 className="text-xl font-extrabold mb-4">Casos</h2>
      {cases.length === 0 && <EmptyState title="Sin casos" />}
      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft border-b-2 border-line bg-paper-2">
              <th className="py-2 px-3">Caso</th>
              <th className="py-2 px-3">Persona</th>
              <th className="py-2 px-3">Estado</th>
              <th className="py-2 px-3">Verificación</th>
              <th className="py-2 px-3">Lugar</th>
              <th className="py-2 px-3">Creado</th>
              <th className="py-2 px-3">Flags</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id} className="border-b border-line hover:bg-paper-2/60">
                <td className="py-2 px-3">
                  <Link href={`/admin/casos/${c.id}`} className="font-mono text-info underline underline-offset-2">{c.case_number}</Link>
                </td>
                <td className="py-2 px-3 font-semibold">{c.person_name}{c.is_minor ? " 🧒" : ""}</td>
                <td className="py-2 px-3"><StatusBadge status={c.status as never} type={c.type as never} /></td>
                <td className="py-2 px-3"><VerifyBadge status={c.verification_status as never} /></td>
                <td className="py-2 px-3">{c.municipality}, {c.department}</td>
                <td className="py-2 px-3">{formatDate(c.created_at)}</td>
                <td className="py-2 px-3">{c.moderation_flag ? <span className="badge badge-red">riesgo</span> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
