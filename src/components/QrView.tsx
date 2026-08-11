import { qrDataUrl, qrUrl } from "@/lib/qr";

/** QR imprimible de un caso. Contiene SOLO el token (URL /p/{token}). */
export async function QrView({ token }: { token: string }) {
  const dataUrl = await qrDataUrl(token);
  const url = qrUrl(token);
  return (
    <div className="text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dataUrl} alt={`Código QR del caso ${token}`} className="mx-auto w-52 h-52" />
      <p className="mt-2 font-mono text-sm text-ink-soft break-all">{url}</p>
      <p className="mt-1 text-xs text-ink-soft">
        El QR contiene solo un código seguro, sin datos personales.
      </p>
    </div>
  );
}
