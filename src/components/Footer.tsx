import { OFFICIAL_LINKS } from "@/lib/constants";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-line bg-paper-2">
      <div className="container-max py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <p className="font-display text-lg font-bold">Encuentra<span className="text-primary">.</span></p>
          <p className="mt-2 text-sm text-ink-soft leading-relaxed">
            Plataforma tecnológica de apoyo comunitario para reunir personas y familias durante emergencias en Colombia.
          </p>
        </div>
        <div>
          <p className="font-bold text-sm mb-2">Autoridades oficiales</p>
          <ul className="space-y-1.5 text-sm">
            {OFFICIAL_LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-info underline underline-offset-2">
                  {l.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold text-sm mb-2">Plataforma</p>
          <ul className="space-y-1.5 text-sm">
            <li><Link href="/privacidad" className="underline underline-offset-2">Política de privacidad</Link></li>
            <li><Link href="/terminos" className="underline underline-offset-2">Términos y condiciones</Link></li>
            <li><Link href="/emergencias" className="underline underline-offset-2">Emergencias</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-ink-soft">
        Plataforma independiente. No reemplaza los mecanismos oficiales de reporte (RND y autoridades).
      </div>
    </footer>
  );
}
