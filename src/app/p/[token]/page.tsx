import Link from "next/link";
import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { resolveQrToken } from "@/lib/qr";
import { getCaseById, getPhotos, getContacts, qrTokenForCase } from "@/server/cases";
import { getAuthUser } from "@/lib/auth";
import { canManageCase, canViewPrivate } from "@/lib/safe";
import { PublicCase } from "@/components/PublicCase";
import { headers } from "next/headers";
import { createHash } from "node:crypto";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ token: string }>;
}

const STATE_COPY = {
  expired: { title: "QR expirado", body: "Este código ya no es válido. Pide uno nuevo a la familia o a un moderador." },
  suspended: { title: "QR suspendido", body: "Este código fue suspendido temporalmente por seguridad." },
  revoked: { title: "QR revocado", body: "Este código fue revocado. La familia puede generar uno nuevo." },
  reported: { title: "QR reportado", body: "Este código fue marcado por un ciudadano. Está bajo revisión." },
  not_found: { title: "QR no encontrado", body: "Este código no corresponde a ningún caso activo. Verifica que esté bien escrito." },
} as const;

export default async function PublicTokenPage({ params }: Props) {
  const { token } = await params;
  const upper = token.toUpperCase();

  const res = await resolveQrToken(upper);

  // Registro del evento de escaneo (trazabilidad, sin datos personales)
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ipHash = ip ? createHash("sha256").update(ip).digest("hex").slice(0, 24) : null;
  if (res.ok) {
    await q(
      `insert into qr_scans (qr_id, case_id, token_prefix, result, ip_hash)
       values ($1, $2, $3, 'ok', $4)`,
      [res.qrId, res.caseId, upper.slice(0, 4), ipHash],
    );
  } else {
    await q(
      `insert into qr_scans (qr_id, case_id, token_prefix, result, ip_hash)
       values (null, null, $1, $2, $3)`,
      [upper.slice(0, 4), res.reason, ipHash],
    );
  }

  if (!res.ok) {
    const copy = STATE_COPY[res.reason];
    return (
      <div className="max-w-md mx-auto text-center">
        <div className="card py-10">
          <p className="text-4xl mb-3" aria-hidden>🔎</p>
          <h1 className="text-2xl font-extrabold">{copy.title}</h1>
          <p className="mt-2 text-ink-soft">{copy.body}</p>
          <Link href="/escanear" className="btn btn-primary mt-6">Escanea otro QR</Link>
        </div>
      </div>
    );
  }

  const c = await getCaseById(res.caseId);
  if (!c) notFound();

  const user = await getAuthUser();
  const canManage = user ? await canManageCase(user, c) : false;
  const privateOk = user ? await canViewPrivate(user, c.id) : false;
  const photos = await getPhotos(c.id);
  const contacts = privateOk ? await getContacts(c.id) : [];
  const qrToken = user && canManage ? await qrTokenForCase(c.id, user) : null;

  return (
    <div className="max-w-5xl mx-auto">
      <PublicCase c={c} photos={photos} contacts={contacts} canManage={canManage} qrToken={qrToken} />
    </div>
  );
}
