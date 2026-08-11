import { getSession } from "@/lib/auth";
import { ReportForm } from "@/components/ReportForm";
import { LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EncontradoPage() {
  const session = await getSession();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-extrabold">Encontré a alguien</h1>
      <p className="text-ink-soft">
        Gracias por ayudar. Si la persona tiene un QR de Encuentra, <LinkButton href="/escanear" variant="ghost" className="!min-h-8 !px-3 text-sm">escanéalo</LinkButton> primero:
        su familia podrá saber que está bien sin exponer datos.
      </p>
      <p className="notice">
        <strong>Antes de registrar:</strong> si la persona está consciente y orientada, pregúntale su nombre y si quiere contactar a su familia.
        No publiques su documento, dirección ni datos médicos. Si es menor de edad o parece vulnerable, prioriza su seguridad y contacta a una autoridad.
      </p>

      {!session && (
        <div className="card text-center py-8">
          <p className="font-bold text-lg">Crea tu cuenta o entra para registrar</p>
          <div className="flex gap-3 justify-center mt-4">
            <LinkButton href="/registro?next=/encontrado" variant="primary">Crear cuenta</LinkButton>
            <LinkButton href="/login?next=/encontrado" variant="secondary">Entrar</LinkButton>
          </div>
        </div>
      )}

      {session && <ReportForm kind="found" />}
    </div>
  );
}
