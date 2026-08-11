import Link from "next/link";
import { adminEvidence, adminCases } from "@/server/admin";
import { EvidenceModerateForm } from "@/components/AdminForms";
import { EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminModeracionPage() {
  const [evidence, flaggedCases] = await Promise.all([
    adminEvidence(),
    adminCases(50).then((c) => c.filter((x) => x.moderation_flag)),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-extrabold mb-2">Aportes ciudadanos por moderar</h2>
        <p className="text-sm text-ink-soft mb-3">
          Incluye aportes anónimos y textos con patrones de riesgo. Aprobar = visible para la familia.
        </p>
        {evidence.length === 0 && <EmptyState title="Sin aportes pendientes" />}
        <div className="space-y-3">
          {evidence.map((e) => (
            <div key={e.id} className="card">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="badge badge-blue">Aporte</span>
                {e.is_anonymous && <span className="badge badge-gray">Anónimo</span>}
                <Link href={`/admin/casos/${e.case_id}`} className="text-info underline underline-offset-2">Ver caso</Link>
                <span className="text-ink-soft">{formatDateTime(e.created_at)}</span>
              </div>
              {e.where_seen && <p className="mt-2 text-sm"><strong>Dónde:</strong> {e.where_seen}</p>}
              {e.municipality && <p className="text-sm"><strong>Municipio:</strong> {e.municipality}</p>}
              <p className="mt-1 text-sm">{e.description}</p>
              {e.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.photo_url} alt="Foto adjunta al aporte" className="mt-2 w-32 h-32 rounded-xl object-cover border-2 border-line" />
              )}
              <EvidenceModerateForm evidenceId={e.id} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-extrabold mb-2">Casos con texto marcado como riesgo</h2>
        {flaggedCases.length === 0 && <p className="card text-ink-soft">Sin casos marcados.</p>}
        <div className="space-y-2">
          {flaggedCases.map((c) => (
            <Link key={c.id} href={`/admin/casos/${c.id}`} className="card block hover:border-primary">
              <p className="font-semibold">{c.person_name} <span className="font-mono text-ink-soft">· {c.case_number}</span></p>
              <p className="text-sm text-ink-soft">Posibles datos personales, teléfonos o señalamientos en el texto.</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
