import { SalvoForm } from "@/components/SalvoForm";

export default function SalvoPage() {
  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold">Estoy a salvo</h1>
        <p className="mt-2 text-ink-soft">
          Confirma que estás bien en segundos. Tu familia recibirá la notificación.
        </p>
      </div>
      <SalvoForm />
      <p className="text-sm text-center text-ink-soft">
        ¿No tienes código? Pide a tu familia el código de su caso, o pídele a un moderador que genere uno.
      </p>
    </div>
  );
}
