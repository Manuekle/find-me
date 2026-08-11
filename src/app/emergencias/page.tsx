import { listActiveEmergencies } from "@/server/cases";
import { EMERGENCY_KIND_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { SafeBanner } from "@/components/SafeBanner";

export const dynamic = "force-dynamic";

export default async function EmergenciasPage() {
  const emergencies = await listActiveEmergencies();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-extrabold">Emergencias activas</h1>
      <p className="text-ink-soft">
        Centros de emergencia para eventos en curso. Los casos asociados pueden o no estar relacionados con el evento:
        no asumimos vínculos automáticos.
      </p>

      {emergencies.length === 0 && (
        <p className="card text-ink-soft">No hay emergencias activas registradas.</p>
      )}

      <div className="space-y-3">
        {emergencies.map((e) => (
          <a key={e.id} href={`/emergencias/${e.slug}`} className="card block hover:border-primary transition-colors">
            <p className="badge badge-red">{EMERGENCY_KIND_LABEL[e.kind as keyof typeof EMERGENCY_KIND_LABEL]}</p>
            <p className="text-xl font-extrabold mt-2">{e.name}</p>
            <p className="text-sm text-ink-soft mt-1">Inicio: {formatDate(e.starts_at)}</p>
            {e.description && <p className="text-sm mt-2">{e.description}</p>}
            {e.affected_municipalities.length > 0 && (
              <p className="text-sm text-ink-soft mt-2">Municipios: {e.affected_municipalities.join(", ")}</p>
            )}
          </a>
        ))}
      </div>

      <SafeBanner />
    </div>
  );
}
