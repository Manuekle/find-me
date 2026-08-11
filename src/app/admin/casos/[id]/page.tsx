import { notFound } from "next/navigation";
import { getCaseById, getPhotos, getContacts } from "@/server/cases";
import { getMatchesForCase } from "@/server/matching";
import { qOne } from "@/lib/db";
import { VerifyForm, QrStateForm } from "@/components/AdminForms";
import { CloseCaseButton } from "@/components/CaseActions";
import { VerifyBadge } from "@/components/VerifyBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminCasoPage({ params }: Props) {
  const { id } = await params;
  const c = await getCaseById(id);
  if (!c) notFound();

  const photos = await getPhotos(c.id);
  const contacts = await getContacts(c.id);
  const matches = await getMatchesForCase(c.id);
  const qr = await qOne<{ state: string; token_prefix: string; created_at: string }>(
    "select state, token_prefix, created_at from qr_codes where case_id = $1 limit 1", [c.id],
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-2xl font-extrabold">{c.person_name}</h2>
        <StatusBadge status={c.status} type={c.type} />
        <VerifyBadge status={c.verification_status} />
        {c.is_minor && <span className="badge badge-red">Menor de edad</span>}
        {c.moderation_flag && <span className="badge badge-red">Texto con riesgo — revisar</span>}
      </div>
      <p className="font-mono text-ink-soft">{c.case_number} · {formatDateTime(c.created_at)}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h3 className="font-extrabold mb-2">Verificación</h3>
          <VerifyForm caseId={c.id} />
        </div>
        <div className="card">
          <h3 className="font-extrabold mb-2">QR</h3>
          {qr ? (
            <>
              <p className="text-sm text-ink-soft mb-2">Prefijo {qr.token_prefix} · creado {formatDateTime(qr.created_at)}</p>
              <QrStateForm caseId={c.id} state={qr.state} />
            </>
          ) : <p className="text-ink-soft text-sm">Sin QR.</p>}
          <div className="mt-4">
            <CloseCaseButton caseId={c.id} caseNumber={c.case_number} />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-extrabold mb-2">Contactos (privados)</h3>
        {contacts.length === 0 && <p className="text-ink-soft text-sm">Sin contactos registrados.</p>}
        <ul className="text-sm space-y-1">
          {contacts.map((ct) => (
            <li key={ct.id}>{ct.contact_name}{ct.relationship ? ` · ${ct.relationship}` : ""}{ct.phone ? ` · ${ct.phone}` : ""}</li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3 className="font-extrabold mb-2">Coincidencias</h3>
        {matches.length === 0 && <p className="text-ink-soft text-sm">Sin coincidencias detectadas.</p>}
        <ul className="text-sm space-y-1">
          {matches.map((m) => (
            <li key={m.id}>Score {m.score}% · {m.status} · {JSON.stringify(m.reasons).slice(0, 160)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
