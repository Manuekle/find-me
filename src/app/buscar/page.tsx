import { searchPublicCases } from "@/server/cases";
import { CaseCard } from "@/components/CaseCard";
import { toPublicView } from "@/lib/safe";
import { DEPARTMENTS } from "@/lib/colombia";
import { VERIFICATION_LABEL, VERIFICATION_STATUS, STATUS_LABEL, CASE_STATUS } from "@/lib/constants";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function BuscarPage({ searchParams }: Props) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

  const q = one("q");
  const results = (q || one("municipality") || one("department") || one("status") || one("verification"))
    ? await searchPublicCases({
        q, municipality: one("municipality"), department: one("department"),
        status: one("status"), verification: one("verification"),
      })
    : [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-extrabold">Buscar persona</h1>
      <p className="text-ink-soft">
        Búsqueda pública limitada por nombre, municipio o departamento. No se pueden buscar documentos de identidad:
        esta plataforma no es una base pública de datos personales.
      </p>

      <form method="get" className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Nombre</span>
            <input className="input" name="q" defaultValue={q} placeholder="Ej: Juan Pérez" />
          </label>
          <label className="block">
            <span className="label">Departamento</span>
            <select className="select" name="department" defaultValue={one("department")}>
              <option value="">Todos</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">Municipio</span>
            <input className="input" name="municipality" defaultValue={one("municipality")} placeholder="Ej: Cali" />
          </label>
          <label className="block">
            <span className="label">Estado</span>
            <select className="select" name="status" defaultValue={one("status")}>
              <option value="">Todos</option>
              {CASE_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="label">Nivel de verificación</span>
          <select className="select" name="verification" defaultValue={one("verification")}>
            <option value="">Todos</option>
            {VERIFICATION_STATUS.map((v) => <option key={v} value={v}>{VERIFICATION_LABEL[v]}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-primary">Buscar</button>
      </form>

      <div className="space-y-3">
        {results.map((c) => <CaseCard key={c.id} c={toPublicView(c)} />)}
        {results.length === 0 && (q || one("municipality") || one("department")) && (
          <EmptyState title="Sin resultados" body="Intenta con otro municipio o nombre." />
        )}
      </div>
    </div>
  );
}
