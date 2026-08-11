// Resolución de tokens QR. El token viaja en la URL /p/{token};
// el servidor resuelve a qué caso pertenece y aplica permisos.
// El token NUNCA contiene datos personales.

import QRCode from "qrcode";
import { qOne } from "./db";
import { hashToken } from "./ids";
import { baseUrl } from "./utils";
import type { QrRow, CaseRow } from "./types";

export type QrResolution =
  | { ok: true; caseId: string; qrId: string; state: "active" }
  | { ok: false; reason: "not_found" | "expired" | "suspended" | "revoked" | "reported" };

export async function resolveQrToken(token: string): Promise<QrResolution> {
  const qr = await qOne<QrRow>("select * from qr_codes where token_hash = $1", [hashToken(token)]);
  if (!qr) return { ok: false, reason: "not_found" };

  if (qr.state === "expired") return { ok: false, reason: "expired" };
  if (qr.state === "suspended") return { ok: false, reason: "suspended" };
  if (qr.state === "revoked") return { ok: false, reason: "revoked" };

  if (qr.expires_at && new Date(qr.expires_at).getTime() < Date.now()) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, caseId: qr.case_id, qrId: qr.id, state: "active" };
}

/** Genera el data URL del QR (para pantalla o impresión). */
export async function qrDataUrl(token: string): Promise<string> {
  const url = `${baseUrl()}/p/${token}`;
  return QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 320 });
}

export function qrUrl(token: string): string {
  return `${baseUrl()}/p/${token}`;
}
