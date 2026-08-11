import { STATUS_LABEL, TYPE_LABEL, type CaseStatus, type CaseType } from "@/lib/constants";

const STATUS_TONE: Record<CaseStatus, string> = {
  searching: "badge-amber",
  found: "badge-green",
  localized_no_contact: "badge-sky",
  safe: "badge-green",
  closed: "badge-gray",
};

export function StatusBadge({ status, type }: { status: CaseStatus; type: CaseType }) {
  const label = status === "searching" && type === "missing" ? "BUSCANDO" : STATUS_LABEL[status].toUpperCase();
  return <span className={`badge ${STATUS_TONE[status]}`}>{label}</span>;
}

export function TypeLabel({ type }: { type: CaseType }) {
  return <span className="text-ink-soft text-sm">{TYPE_LABEL[type]}</span>;
}
