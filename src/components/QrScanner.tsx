"use client";

// Escáner QR: usa BarcodeDetector (Chromium) con fallback manual.
// Al leer, navega a /p/{token} — el servidor valida estado y permisos.

import { useRef, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui";

type Detector = {
  detect: (src: CanvasImageSource | Blob) => Promise<{ rawValue: string }[]>;
};

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => Detector;
  }
}

export function QrScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [scanning, setScanning] = useState(true);
  const router = useRouter();

  const handleToken = useCallback((token: string) => {
    const t = token.trim().toUpperCase().replace(/^.*\/p\//, "").replace(/[^0-9A-HJKMNP-TV-Z]/g, "");
    if (t.length >= 6) router.push(`/p/${t}`);
  }, [router]);

  useEffect(() => {
    if (!scanning) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let raf = 0;

    const DetectorCtor = window.BarcodeDetector;
    if (!DetectorCtor) {
      setError("Tu navegador no tiene cámara QR. Usa el ingreso manual.");
      setScanning(false);
      return;
    }

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const detector = new DetectorCtor({ formats: ["qr_code"] });
        const tick = async () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) {
            raf = requestAnimationFrame(tick);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              handleToken(codes[0].rawValue);
              return;
            }
          } catch {
            /* frame no listo */
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        if (!cancelled) {
          setError("No se pudo acceder a la cámara. Usa el ingreso manual.");
          setScanning(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning, handleToken]);

  return (
    <div>
      <div className="relative rounded-2xl overflow-hidden border-2 border-line bg-black aspect-square max-w-sm mx-auto">
        <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-4 border-white/80 rounded-2xl" />
        </div>
      </div>

      {error && <p className="notice-danger mt-3" role="alert">{error}</p>}

      <form
        className="mt-5 max-w-sm mx-auto"
        onSubmit={(e) => {
          e.preventDefault();
          handleToken(manual);
        }}
      >
        <label className="label" htmlFor="manual-token">Código del QR (ingreso manual)</label>
        <div className="flex gap-2">
          <input
            id="manual-token"
            className="input font-mono uppercase"
            value={manual}
            onChange={(e) => setManual(e.target.value.toUpperCase())}
            placeholder="Ej: 8F42KQ9X"
            maxLength={10}
            autoComplete="off"
          />
          <Button type="submit" variant="primary" className="shrink-0">Revisar</Button>
        </div>
        <p className="hint">El código aparece debajo del QR impreso.</p>
      </form>
    </div>
  );
}
