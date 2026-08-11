import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto text-center py-16">
      <p className="text-6xl mb-4" aria-hidden>🧭</p>
      <h1 className="text-2xl font-extrabold">No encontramos eso</h1>
      <p className="mt-2 text-ink-soft">El caso pudo ser cerrado, no compartirse públicamente, o la dirección es incorrecta.</p>
      <Link href="/" className="btn btn-primary mt-6">Volver al inicio</Link>
    </div>
  );
}
