import { RegistroForm } from "@/components/AuthForms";

export const metadata = { title: "Crear cuenta — Encuentra" };

export default function RegistroPage() {
  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-3xl font-extrabold mb-2 text-center">Crear cuenta</h1>
      <p className="text-ink-soft text-center mb-6 text-sm">
        Gratuita. Necesaria para crear reportes y gestionar casos de tu familia.
      </p>
      <RegistroForm />
    </div>
  );
}
