import { adminAudit } from "@/server/admin";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminAuditoriaPage() {
  const logs = await adminAudit(300);

  return (
    <div>
      <h2 className="text-xl font-extrabold mb-2">Auditoría</h2>
      <p className="text-sm text-ink-soft mb-4">Registro append-only: no se puede modificar ni borrar (trigger en la base).</p>
      {logs.length === 0 && <EmptyState title="Sin registros" />}
      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft border-b-2 border-line bg-paper-2">
              <th className="py-2 px-3">Cuándo</th>
              <th className="py-2 px-3">Actor</th>
              <th className="py-2 px-3">Rol</th>
              <th className="py-2 px-3">Acción</th>
              <th className="py-2 px-3">Entidad</th>
              <th className="py-2 px-3">Cambio</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-line">
                <td className="py-2 px-3 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                <td className="py-2 px-3 font-mono text-xs">{l.actor_user_id?.slice(0, 8) ?? "anónimo"}</td>
                <td className="py-2 px-3">{l.actor_role ?? "—"}</td>
                <td className="py-2 px-3 font-mono text-xs">{l.action}</td>
                <td className="py-2 px-3">{l.entity}</td>
                <td className="py-2 px-3 text-xs text-ink-soft">
                  {l.before ? `A: ${JSON.stringify(l.before).slice(0, 60)}` : ""}
                  {l.after ? ` → ${JSON.stringify(l.after).slice(0, 80)}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
