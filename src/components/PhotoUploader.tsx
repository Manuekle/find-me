"use client";

// Subida de foto con validación real del lado servidor (magic bytes, tamaño).
// Devuelve la URL vía onChange. Muestra preview y estado.

import { useRef, useState } from "react";
import { subirImagen } from "@/actions/upload";

export function PhotoUploader({
  onUrl, label = "Fotografía", hint,
}: { onUrl: (url: string | null) => void; label?: string; hint?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    if (file.size > 5 * 1024 * 1024) {
      setErr("Máximo 5 MB");
      return;
    }
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await subirImagen(fd);
      if (!res.ok) {
        setErr(res.error);
        setPreview(null);
        onUrl(null);
      } else {
        onUrl(res.url);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-3">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Vista previa de la foto" className="w-16 h-16 rounded-xl object-cover border-2 border-line" />
        ) : (
          <div className="w-16 h-16 rounded-xl border-2 border-dashed border-line flex items-center justify-center text-ink-soft" aria-hidden>
            {busy ? "…" : "+"}
          </div>
        )}
        <div>
          <button type="button" className="btn btn-secondary !min-h-10 text-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? "Subiendo…" : "Elegir foto"}
          </button>
          <p className="hint">JPG, PNG o WEBP · máx 5 MB{err ? ` · ${err}` : ""}</p>
        </div>
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
    </div>
  );
}
