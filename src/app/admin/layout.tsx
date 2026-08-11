import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel de administración — Encuentra",
  robots: { index: false, follow: false },
};

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/casos", label: "Casos" },
  { href: "/admin/coincidencias", label: "Coincidencias" },
  { href: "/admin/verificaciones", label: "Verificaciones" },
  { href: "/admin/moderacion", label: "Moderación" },
  { href: "/admin/emergencias", label: "Emergencias" },
  { href: "/admin/usuarios", label: "Usuarios" },
  { href: "/admin/auditoria", label: "Auditoría" },
  { href: "/admin/configuracion", label: "Configuración" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("MODERATOR");
  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-extrabold mb-1">Panel de administración</h1>
      <p className="text-ink-soft text-sm mb-5">Solo personal autorizado. Cada acción queda en la auditoría.</p>
      <nav className="flex gap-1.5 flex-wrap mb-6" aria-label="Administración">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={cn("btn btn-ghost !min-h-9 !px-3 text-sm")}>
            {l.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
