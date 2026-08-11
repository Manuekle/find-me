import Link from "next/link";
import { getSession } from "@/lib/auth";

export async function Nav() {
  const session = await getSession();
  return (
    <header className="border-b-2 border-line bg-paper sticky top-0 z-40">
      <nav className="container-max flex items-center justify-between gap-3 py-3" aria-label="Principal">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          Encuentra<span className="text-primary">.</span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
          <Link href="/buscar" className="btn btn-ghost !min-h-10 !px-3 text-sm">Buscar</Link>
          <Link href="/reportar" className="btn btn-ghost !min-h-10 !px-3 text-sm">Reportar</Link>
          <Link href="/salvo" className="btn btn-safe !min-h-10 !px-3 text-sm">Estoy a salvo</Link>
          {session ? (
            <Link href="/perfil" className="btn btn-secondary !min-h-10 !px-3 text-sm">
              Mi cuenta
            </Link>
          ) : (
            <Link href="/login" className="btn btn-secondary !min-h-10 !px-3 text-sm">Entrar</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
