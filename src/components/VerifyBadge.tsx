import { VERIFICATION_LABEL, type VerificationStatus } from "@/lib/constants";

const TONE: Record<VerificationStatus, string> = {
  UNVERIFIED: "badge-gray",
  COMMUNITY_REPORTED: "badge-amber",
  PARTIALLY_VERIFIED: "badge-sky",
  VERIFIED: "badge-green",
  RESOLVED: "badge-gray",
};

/** Badge de nivel de verificación — visible en TODOS los reportes (anti-desinformación). */
export function VerifyBadge({ status }: { status: VerificationStatus }) {
  return (
    <span className={`badge ${TONE[status]}`} title="Nivel de verificación de esta información">
      {VERIFICATION_LABEL[status]}
    </span>
  );
}
