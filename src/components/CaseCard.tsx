import Link from "next/link";
import type { PublicCaseView } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { VerifyBadge } from "./VerifyBadge";
import { StatusBadge } from "./StatusBadge";

export function CaseCard({ c }: { c: PublicCaseView }) {
  const photo = c.photos[0]?.url;
  return (
    <Link href={`/casos/${encodeURIComponent(c.case_number)}`} className="block card hover:border-primary transition-colors">
      <div className="flex gap-4">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={`Fotografía de ${c.person_name}`} className="w-20 h-20 rounded-xl object-cover border-2 border-line shrink-0" />
        ) : (
          <div className="w-20 h-20 rounded-xl bg-paper-2 border-2 border-line flex items-center justify-center text-2xl font-bold text-ink-soft shrink-0" aria-hidden>
            {c.person_name.trim().charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-lg leading-tight truncate">{c.person_name}</p>
            <StatusBadge status={c.status} type={c.type} />
          </div>
          <p className="text-sm text-ink-soft mt-0.5">
            {c.municipality}, {c.department}
            {c.last_contact_at ? ` · Último contacto: ${formatDate(c.last_contact_at)}` : ""}
          </p>
          <div className="mt-1.5"><VerifyBadge status={c.verification_status} /></div>
        </div>
      </div>
    </Link>
  );
}
