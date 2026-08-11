"use client";

// MODO ESTOY A SALVO: máx. velocidad. Código del QR + nombre.

import { useState } from "react";
import { marcarEstoySalvo } from "@/actions/salvo";
import { Button, Card, Field } from "./ui";
import { DEPARTMENTS } from "@/lib/colombia";

export function SalvoForm() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ caseNumber: string } | null>(null);
  const [form, setForm] = useState({ case_token: "", person_name: "", municipality: "", department: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await marcarEstoySalvo({
      case_token: form.case_token.trim().toUpperCase(),
      person_name: form.person_name.trim(),
      municipality: form.municipality || null,
      department: form.department || null,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setDone({ caseNumber: res.caseNumber });
  }

  if (done) {
    return (
      <Card className="text-center py-10">
        <p className="text-5xl" aria-hidden>✓</p>
        <p className="text-2xl font-extrabold mt-3 text-safe">¡Estás a salvo!</p>
        <p className="mt-2 text-ink-soft">
          Tu familia fue notificada{form.municipality ? ` desde ${form.municipality}` : ""}.
        </p>
        <p className="mt-1 text-sm text-ink-soft">Caso {done.caseNumber}</p>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-1">
      <p className="text-sm text-ink-soft">
        Tienes el código de un QR de Encuentra (aparece debajo del QR). Comparte tu nombre para confirmar.
        Toma segundos.
      </p>
      {err && <p className="notice-danger" role="alert">{err}</p>}

      <Field label="Código del QR">
        <input className="input font-mono uppercase" required maxLength={10} value={form.case_token}
          onChange={(e) => setForm((f) => ({ ...f, case_token: e.target.value.toUpperCase() }))}
          placeholder="Ej: 8F42KQ9X" autoComplete="off" />
      </Field>
      <Field label="Tu nombre">
        <input className="input" required minLength={2} value={form.person_name}
          onChange={(e) => setForm((f) => ({ ...f, person_name: e.target.value }))} autoComplete="name" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ubicación aproximada (opcional)">
          <input className="input" value={form.municipality} onChange={(e) => setForm((f) => ({ ...f, municipality: e.target.value }))} placeholder="Municipio" />
        </Field>
        <Field label="Departamento (opcional)">
          <select className="select" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}>
            <option value="">—</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
      </div>

      <Button type="submit" variant="safe" className="w-full btn-lg mt-2" disabled={busy}>
        {busy ? "Confirmando…" : "Estoy a salvo"}
      </Button>
      <p className="hint text-center">Solo confirma que estás bien. No se comparte tu ubicación exacta.</p>
    </form>
  );
}
