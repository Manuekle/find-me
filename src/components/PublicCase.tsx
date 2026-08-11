import { formatDate, formatDateTime } from "@/lib/utils";
import type { CaseRow, PhotoRow, ContactRow } from "@/lib/types";
import { VerifyBadge } from "./VerifyBadge";
import { StatusBadge } from "./StatusBadge";
import { EvidenceForm } from "./EvidenceForm";
import { QrView } from "./QrView";
import { MINOR_NOTICE, OFFICIAL_LINKS, RND_NOTICE } from "@/lib/constants";
import { CloseCaseButton, ShareButton } from "./CaseActions";

interface Props {
  c: CaseRow;
  photos: PhotoRow[];
  contacts: ContactRow[];
  canManage: boolean;
  qrToken: string | null;
  isNew?: boolean;
}

export function PublicCase({ c, photos, contacts, canManage, qrToken, isNew }: Props) {
  const photo = photos.find((p) => p.kind === "person")?.url;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        {isNew && (
          <p className="notice mb-4 font-bold">
            ✓ Reporte creado. Comparte el QR o el código con tu familia. Tu número de caso: <span className="font-mono">{c.case_number}</span>
          </p>
        )}

        <div className="card">
          <div className="flex items-start gap-5">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={`Fotografía de ${c.person_name}`} className="w-28 h-28 rounded-2xl object-cover border-2 border-line shrink-0" />
            ) : (
              <div className="w-28 h-28 rounded-2xl bg-paper-2 border-2 border-line flex items-center justify-center text-4xl font-bold text-ink-soft shrink-0" aria-hidden>
                {c.person_name.trim().charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-soft uppercase tracking-wide">
                {c.type === "missing" ? "Persona buscada" : c.type === "found" ? "Persona encontrada" : "Persona a salvo"}
              </p>
              <h1 className="text-3xl font-extrabold leading-tight mt-0.5">{c.person_name}</h1>
              <div className="flex flex-wrap gap-2 mt-2">
                <StatusBadge status={c.status} type={c.type} />
                <VerifyBadge status={c.verification_status} />
              </div>
            </div>
          </div>

          {c.is_minor && <p className="notice-danger mt-4 text-sm">{MINOR_NOTICE}</p>}
          {!c.verification_status || c.verification_status === "UNVERIFIED" || c.verification_status === "COMMUNITY_REPORTED" ? (
            <p className="notice mt-4 text-sm">
              Esta información es un reporte comunitario y puede no estar verificada. No compartas datos sin confirmar.
            </p>
          ) : null}

          <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 text-sm">
            <div><dt className="font-bold text-ink-soft">Último contacto</dt><dd>{formatDateTime(c.last_contact_at)}</dd></div>
            <div><dt className="font-bold text-ink-soft">Municipio</dt><dd>{c.municipality}, {c.department}</dd></div>
            {c.last_seen_location ? (
              <div className="sm:col-span-2"><dt className="font-bold text-ink-soft">Última ubicación conocida</dt><dd>{c.last_seen_location}</dd></div>
            ) : null}
            {c.approx_age != null ? <div><dt className="font-bold text-ink-soft">Edad aproximada</dt><dd>{c.approx_age} años</dd></div> : null}
            {c.person_alias ? <div><dt className="font-bold text-ink-soft">Alias</dt><dd>{c.person_alias}</dd></div> : null}
            {c.physical_description ? (
              <div className="sm:col-span-2"><dt className="font-bold text-ink-soft">Descripción física</dt><dd>{c.physical_description}</dd></div>
            ) : null}
            {c.clothing ? (
              <div className="sm:col-span-2"><dt className="font-bold text-ink-soft">Ropa que llevaba</dt><dd>{c.clothing}</dd></div>
            ) : null}
            {c.additional_info ? (
              <div className="sm:col-span-2"><dt className="font-bold text-ink-soft">Información relevante</dt><dd>{c.additional_info}</dd></div>
            ) : null}
            <div><dt className="font-bold text-ink-soft">Número de caso</dt><dd className="font-mono">{c.case_number}</dd></div>
            <div><dt className="font-bold text-ink-soft">Reporte creado</dt><dd>{formatDate(c.created_at)}</dd></div>
          </dl>

          <div className="flex flex-wrap gap-3 mt-6">
            <ShareButton />
            {canManage && (
              <>
                <a href={`/perfil?caso=${encodeURIComponent(c.case_number)}`} className="btn btn-secondary">Gestionar caso</a>
                <CloseCaseButton caseId={c.id} caseNumber={c.case_number} />
              </>
            )}
          </div>
        </div>

        <div className="card mt-6">
          <h2 className="text-xl font-extrabold mb-3">Tengo información</h2>
          <EvidenceForm caseId={c.id} caseNumber={c.case_number} />
        </div>
      </div>

      <aside className="space-y-5">
        {canManage && qrToken && (
          <div className="card">
            <h2 className="font-extrabold mb-2">QR del caso</h2>
            <QrView token={qrToken} />
          </div>
        )}

        {canManage && contacts.length > 0 && (
          <div className="card">
            <h2 className="font-extrabold mb-2">Contactos (privado)</h2>
            <ul className="text-sm space-y-2">
              {contacts.map((ct) => (
                <li key={ct.id}>
                  <strong>{ct.contact_name}</strong>
                  {ct.relationship ? <span className="text-ink-soft"> · {ct.relationship}</span> : null}
                  {ct.phone ? <p className="font-mono text-ink-soft">{ct.phone}</p> : null}
                </li>
              ))}
            </ul>
            <p className="hint mt-2">Visible solo para la familia autorizada y moderadores.</p>
          </div>
        )}

        <div className="card text-sm">
          <p className="font-bold mb-1">Reporte oficial</p>
          {c.official_verified && c.official_entity ? (
            <p>Registrado ante {c.official_entity}{c.official_case_number ? ` (${c.official_case_number})` : ""}. Verificado con integración oficial.</p>
          ) : (
            <p className="text-ink-soft">
              No se afirma un registro oficial. Si tienes un número de reporte ante autoridad, indícalo al gestionar el caso.
            </p>
          )}
        </div>

        <div className="notice">
          <p className="text-sm">{RND_NOTICE}</p>
          <ul className="mt-2 text-sm">
            {OFFICIAL_LINKS.map((l) => (
              <li key={l.href}><a href={l.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-semibold">{l.name}</a></li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
