import { adminEmergencies } from "@/server/admin";
import { EmergencyForm, CloseEmergencyButton } from "@/components/AdminForms";
import { EMERGENCY_KIND_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEmergenciasPage() {
  const emergencies = await adminEmergencies();

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h2 className="text-xl font-extrabold mb-4">Emergencias</h2>
        <div className="space-y-3">
          {emergencies.map((e) => (
            <div key={e.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">{e.name}</p>
                <span className={`badge ${e.status === "active" ? "badge-red" : "badge-gray"}`}>
                  {e.status === "active" ? "Activa" : "Cerrada"}
                </span>
              </div>
              <p className="text-sm text-ink-soft mt-1">
                {EMERGENCY_KIND_LABEL[e.kind as keyof typeof EMERGENCY_KIND_LABEL]} · {formatDate(e.starts_at)} · {e.case_count} casos
              </p>
              {e.status === "active" && <div className="mt-2"><CloseEmergencyButton id={e.id} /></div>}
            </div>
          ))}
          {emergencies.length === 0 && <p className="card text-ink-soft">Sin emergencias registradas.</p>}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-extrabold mb-4">Nueva emergencia</h2>
        <EmergencyForm />
      </div>
    </div>
  );
}
