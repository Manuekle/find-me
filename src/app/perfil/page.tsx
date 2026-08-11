import Link from "next/link";
import { requireUser, isModerator } from "@/lib/auth";
import { myCases, myNotifications } from "@/server/admin";
import { qrTokenForCase } from "@/server/cases";
import { getCaseByNumber } from "@/server/cases";
import { cerrarSesion } from "@/actions/auth";
import { QrView } from "@/components/QrView";
import { VerifyBadge } from "@/components/VerifyBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { LinkButton, Card } from "@/components/ui";
import { FamilyLinkForm } from "@/components/FamilyLinkForm";
import { PushToggle } from "@/components/PushToggle";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const [cases, notifications] = await Promise.all([myCases(user.id), myNotifications(user.id)]);

  // QR de un caso específico (desde "Gestionar caso")
  let qrCase: { caseNumber: string; token: string } | null = null;
  if (sp.caso) {
    const c = await getCaseByNumber(sp.caso);
    if (c) {
      const token = await qrTokenForCase(c.id, user);
      if (token) qrCase = { caseNumber: c.case_number, token };
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Hola, {user.name.split(" ")[0]}</h1>
          <p className="text-ink-soft">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <LinkButton href="/reportar" variant="primary">Nuevo reporte</LinkButton>
          {isModerator(user) && <LinkButton href="/admin" variant="secondary">Panel admin</LinkButton>}
          <form action={cerrarSesion}><button type="submit" className="btn btn-ghost">Salir</button></form>
        </div>
      </div>

      {qrCase && (
        <Card>
          <h2 className="font-extrabold mb-3">QR del caso {qrCase.caseNumber}</h2>
          <QrView token={qrCase.token} />
        </Card>
      )}

      <section>
        <h2 className="text-xl font-extrabold mb-3">Mis casos</h2>
        {cases.length === 0 && (
          <Card>
            <p className="text-ink-soft">Aún no tienes casos. <Link href="/reportar" className="text-info underline underline-offset-2 font-semibold">Crea el primero</Link> o vincúlate a uno familiar con su código.</p>
          </Card>
        )}
        <div className="space-y-3">
          {cases.map((c) => (
            <Link key={c.id} href={`/casos/${encodeURIComponent(c.case_number)}`} className="card block hover:border-primary transition-colors">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{c.person_name}</p>
                <StatusBadge status={c.status as never} type={c.type as never} />
                <VerifyBadge status={c.verification_status as never} />
                {c.moderation_flag && <span className="badge badge-red">En revisión</span>}
              </div>
              <p className="text-sm text-ink-soft mt-1 font-mono">{c.case_number} · {c.municipality}, {c.department}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-extrabold mb-3">Vincularme como familia de un caso</h2>
        <Card>
          <FamilyLinkForm />
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-extrabold mb-3">Notificaciones</h2>
        <div className="space-y-3">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">Avisos en el navegador</p>
                <p className="text-sm text-ink-soft">Sin necesidad de email ni cuenta externa. Gratis y privado.</p>
              </div>
              <PushToggle />
            </div>
          </Card>
          {notifications.length === 0 && <Card><p className="text-ink-soft">Sin notificaciones.</p></Card>}
          <div className="space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className={`card !py-3 ${n.read_at ? "" : "border-primary"}`}>
                <p className="font-bold text-sm">{n.title}</p>
                <p className="text-sm text-ink-soft">{n.body}</p>
                <p className="text-xs text-ink-soft mt-1">{timeAgo(n.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
