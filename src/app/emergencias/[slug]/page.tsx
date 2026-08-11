import { notFound } from "next/navigation";
import { qOne } from "@/lib/db";
import { listCasesForEmergency } from "@/server/cases";
import { EMERGENCY_KIND_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { CaseCard } from "@/components/CaseCard";
import { toPublicView } from "@/lib/safe";
import { SafeBanner } from "@/components/SafeBanner";
import type { EmergencyRow } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function EmergenciaPage({ params }: Props) {
  const { slug } = await params;
  const e = await qOne<EmergencyRow>("select * from emergencies where slug = $1", [slug]);
  if (!e) notFound();

  const cases = await listCasesForEmergency(e.id);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <p className="badge badge-red">{EMERGENCY_KIND_LABEL[e.kind as keyof typeof EMERGENCY_KIND_LABEL]}</p>
      <h1 className="text-3xl font-extrabold">{e.name}</h1>
      <p className="text-ink-soft">Inicio: {formatDate(e.starts_at)}</p>
      {e.description && <p>{e.description}</p>}
      <p className="notice">
        Los casos listados pueden o no estar relacionados con este evento. La relación con una emergencia no se
        asume automáticamente.
      </p>

      <h2 className="text-xl font-extrabold">Casos asociados</h2>
      {cases.length === 0 && <p className="card text-ink-soft">Aún no hay casos asociados a esta emergencia.</p>}
      <div className="space-y-3">
        {cases.map((c) => <CaseCard key={c.id} c={toPublicView(c)} />)}
      </div>

      <SafeBanner />
    </div>
  );
}
