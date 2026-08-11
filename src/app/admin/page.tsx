import { adminStats, adminQrScans } from "@/server/admin";
import { StatCard, Card } from "@/components/ui";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const stats = await adminStats();
  const scans = await adminQrScans(10);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Casos activos" value={stats?.active ?? "0"} tone="amber" />
        <StatCard label="Coincidencias pendientes" value={stats?.pending_matches ?? "0"} tone="blue" />
        <StatCard label="Aportes por moderar" value={stats?.pending_evidence ?? "0"} tone="red" />
        <StatCard label="Escaneos QR" value={stats?.scans ?? "0"} />
      </div>

      <Card>
        <h2 className="font-extrabold mb-3">Escaneos QR recientes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft border-b-2 border-line">
                <th className="py-2 pr-3">Caso</th>
                <th className="py-2 pr-3">Prefijo</th>
                <th className="py-2 pr-3">Resultado</th>
                <th className="py-2">Cuándo</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((s, i) => (
                <tr key={i} className="border-b border-line">
                  <td className="py-2 pr-3 font-mono">{s.case_number ?? "—"}</td>
                  <td className="py-2 pr-3 font-mono">{s.token_prefix}</td>
                  <td className="py-2 pr-3">{s.result}</td>
                  <td className="py-2">{timeAgo(s.created_at)}</td>
                </tr>
              ))}
              {scans.length === 0 && <tr><td colSpan={4} className="py-4 text-ink-soft">Sin escaneos aún.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
