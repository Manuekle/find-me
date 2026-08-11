import { QrScanner } from "@/components/QrScanner";

export default function EscanearPage() {
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold">Escanea un código QR</h1>
        <p className="mt-2 text-ink-soft">
          El QR contiene solo un código seguro. La cámara no guarda imágenes: el servidor valida el código y muestra
          únicamente la información autorizada.
        </p>
      </div>
      <QrScanner />
    </div>
  );
}
