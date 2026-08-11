import { getSession } from "@/lib/auth";
import { ReportForm } from "@/components/ReportForm";
import { LinkButton } from "@/components/ui";
import { SafeBanner } from "@/components/SafeBanner";

export const dynamic = "force-dynamic";

export default async function ReportarPage() {
  const session = await getSession();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-extrabold">Reportar persona</h1>
      <p className="text-ink-soft">
        Una persona puede estar incomunicada sin estar desaparecida. Elige el tipo correcto de reporte:
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <LinkButton href="/reportar" variant="primary">Busco a una persona</LinkButton>
        <LinkButton href="/encontrado" variant="secondary">Encontré a alguien</LinkButton>
      </div>

      {!session && (
        <p className="notice">
          Para crear un reporte necesitas una cuenta (gratuita). Así podemos proteger los datos y darte control del caso.
          <LinkButton href="/registro" variant="ghost" className="!min-h-10 mt-2 text-sm">Crear cuenta</LinkButton>
        </p>
      )}

      {session ? (
        <ReportForm kind="missing" />
      ) : (
        <div className="card text-center py-8">
          <p className="font-bold text-lg">Crea tu cuenta o entra para reportar</p>
          <div className="flex gap-3 justify-center mt-4">
            <LinkButton href="/registro?next=/reportar" variant="primary">Crear cuenta</LinkButton>
            <LinkButton href="/login?next=/reportar" variant="secondary">Entrar</LinkButton>
          </div>
        </div>
      )}

      <SafeBanner />
    </div>
  );
}
