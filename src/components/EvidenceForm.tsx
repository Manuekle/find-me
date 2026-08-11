"use client";

// "Tengo información" — aporte ciudadano. Anónimo permitido; siempre modera.

import { useState } from "react";
import { aportarInformacion } from "@/actions/evidence";
import { Button, Card, Field } from "./ui";
import { PhotoUploader } from "./PhotoUploader";

export function EvidenceForm({ caseId, caseNumber }: { caseId: string; caseNumber: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [form, setForm] = useState({ where_seen: "", seen_at: "", municipality: "", description: "", reporter_name: "" });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await aportarInformacion({
      case_id: caseId,
      where_seen: form.where_seen || null,
      seen_at: form.seen_at ? new Date(form.seen_at).toISOString() : null,
      municipality: form.municipality || null,
      description: form.description,
      reporter_name: anonymous ? null : (form.reporter_name || null),
      is_anonymous: anonymous,
      photo_url: photo,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <Card>
        <p className="font-bold text-lg">Gracias por tu aporte.</p>
        <p className="mt-1 text-ink-soft">
          La información fue recibida y pasará por revisión antes de usarse. La familia puede verla cuando sea aprobada.
        </p>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="card">
      <p className="text-sm text-ink-soft mb-3">
        Tu información sobre el caso <strong>{caseNumber}</strong> ayuda a reunir a esta familia. Evita acusaciones: solo comparte lo que viste.
      </p>
      {err && <p className="notice-danger" role="alert">{err}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="¿Dónde viste a la persona?">
          <input className="input" value={form.where_seen} onChange={set("where_seen")} placeholder="Ej: parque, supermercado, ruta…" />
        </Field>
        <Field label="Municipio">
          <input className="input" value={form.municipality} onChange={set("municipality")} />
        </Field>
      </div>
      <Field label="Fecha y hora aproximada">
        <input className="input" type="datetime-local" value={form.seen_at} onChange={set("seen_at")} />
      </Field>
      <Field label="Descripción">
        <textarea className="textarea" required minLength={5} value={form.description} onChange={set("description")} placeholder="Qué viste, cómo iba vestida, con quién estaba…" />
      </Field>
      <PhotoUploader onUrl={setPhoto} label="Fotografía (opcional)" hint="Solo si es apropiado tomarla." />

      <label className="flex items-start gap-2 mt-3">
        <input type="checkbox" className="mt-1 w-5 h-5" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
        <span className="text-sm">Prefiero reportar de forma anónima (la información pasa igual por moderación).</span>
      </label>
      {!anonymous && (
        <div className="mt-3">
          <Field label="Tu nombre (opcional)">
            <input className="input" value={form.reporter_name} onChange={set("reporter_name")} />
          </Field>
        </div>
      )}

      <Button type="submit" variant="primary" className="w-full mt-4" disabled={busy}>
        {busy ? "Enviando…" : "Enviar información"}
      </Button>
    </form>
  );
}
