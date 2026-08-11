import { homeStats, recentPublicCases, listActiveEmergencies } from "@/server/cases";
import { SafeBanner } from "@/components/SafeBanner";
import { CaseCard } from "@/components/CaseCard";
import { StatCard, LinkButton } from "@/components/ui";
import { toPublicView } from "@/lib/safe";
import { EMERGENCY_KIND_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, recent, emergencies] = await Promise.all([homeStats(), recentPublicCases(6), listActiveEmergencies()]);

  return (
    <div className="space-y-12">
      <section className="text-center py-6 sm:py-10">
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-tight">
          Que nadie quede <span className="text-primary">sin encontrar</span>.
        </h1>
        <p className="mt-4 text-lg text-ink-soft max-w-2xl mx-auto">
          Una plataforma para ayudar a reunir personas y familias durante emergencias.
        </p>

        <div className="mt-8 grid gap-3 max-w-2xl mx-auto sm:grid-cols-2">
          <LinkButton href="/buscar" variant="primary" className="btn-lg">Buscar persona</LinkButton>
          <LinkButton href="/reportar" variant="secondary" className="btn-lg">Reportar persona</LinkButton>
          <LinkButton href="/salvo" variant="safe" className="btn-lg">Estoy a salvo</LinkButton>
          <LinkButton href="/escanear" variant="ghost" className="btn-lg">Escanear QR</LinkButton>
        </div>
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard label="Casos activos" value={stats.active_cases} tone="amber" />
        <StatCard label="Personas encontradas" value={stats.found} tone="green" />
        <StatCard label="Personas a salvo" value={stats.safe} tone="green" />
        <StatCard label="Casos verificados" value={stats.verified} tone="blue" />
        <StatCard label="Emergencias activas" value={stats.emergencies} tone="red" />
      </section>

      <SafeBanner />

      {emergencies.length > 0 && (
        <section>
          <h2 className="text-2xl font-extrabold mb-4">Emergencias activas</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {emergencies.map((e) => (
              <a key={e.id} href={`/emergencias/${e.slug}`} className="card hover:border-primary transition-colors">
                <p className="badge badge-red mb-2">{EMERGENCY_KIND_LABEL[e.kind as keyof typeof EMERGENCY_KIND_LABEL]}</p>
                <p className="font-bold text-lg">{e.name}</p>
                <p className="text-sm text-ink-soft mt-1">Desde {formatDate(e.starts_at)}</p>
                {e.affected_municipalities.length > 0 && (
                  <p className="text-sm text-ink-soft mt-1">{e.affected_municipalities.slice(0, 4).join(", ")}</p>
                )}
              </a>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-extrabold">Reportes recientes</h2>
          <a href="/buscar" className="text-info underline underline-offset-2 font-semibold text-sm">Ver todos</a>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {recent.map((c) => <CaseCard key={c.id} c={toPublicView(c)} />)}
          {recent.length === 0 && (
            <p className="text-ink-soft col-span-2">Aún no hay reportes públicos.</p>
          )}
        </div>
      </section>
    </div>
  );
}
