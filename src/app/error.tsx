"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error("Error no capturado:", error);
  return (
    <div className="max-w-md mx-auto text-center py-16">
      <p className="text-6xl mb-4" aria-hidden="true">⚠️</p>
      <h1 className="text-2xl font-extrabold mb-2">Algo salió mal</h1>
      <p className="text-ink-soft mb-6">Intenta de nuevo. Si el problema persiste, contacta a las autoridades oficiales o al equipo de la plataforma.</p>
      <button type="button" onClick={reset} className="btn btn-primary">
        Reintentar
      </button>
    </div>
  );
}
