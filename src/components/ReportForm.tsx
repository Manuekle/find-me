"use client";

// Flujo A/B: reportar persona (buscada, encontrada, a salvo).
// Campos mínimos bajo estrés: nombre, lugar, fecha. El resto opcional.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { crearCaso } from "@/actions/cases";
import { Button, Card, Field } from "./ui";
import { PhotoUploader } from "./PhotoUploader";
import { DEPARTMENTS, MUNICIPALITIES_BY_DEPARTMENT } from "@/lib/colombia";

type Kind = "missing" | "found" | "safe";

export function ReportForm({ kind }: { kind: Kind }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [dept, setDept] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [consent, setConsent] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(true);
  const [form, setForm] = useState({
    person_name: "", person_alias: "", approx_age: "", sex: "" as "" | "F" | "M" | "O",
    physical_description: "", clothing: "", additional_info: "",
    municipality: "", last_seen_location: "", last_contact_at: "",
    reporter_name: "", reporter_phone: "", reporter_relation: "",
    official_case_number: "", official_entity: "", emergency_id: "",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await crearCaso({
        type: kind,
        person_name: form.person_name,
        person_alias: form.person_alias || null,
        approx_age: form.approx_age ? Number(form.approx_age) : null,
        sex: form.sex,
        is_minor: isMinor,
        physical_description: form.physical_description || null,
        clothing: form.clothing || null,
        additional_info: form.additional_info || null,
        municipality: form.municipality,
        department: dept,
        last_seen_location: form.last_seen_location || null,
        last_contact_at: form.last_contact_at ? new Date(form.last_contact_at).toISOString() : null,
        reporter_name: form.reporter_name,
        reporter_phone: form.reporter_phone || null,
        reporter_relation: form.reporter_relation || null,
        official_case_number: form.official_case_number || null,
        official_entity: form.official_entity || null,
        emergency_id: form.emergency_id || null,
        public_share: consent,
        photos_public: photoConsent,
        photo_urls: photo ? [photo] : [],
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      router.push(`/casos/${encodeURIComponent(res.caseNumber!)}?nuevo=1`);
    } finally {
      setBusy(false);
    }
  }

  const munies = dept ? MUNICIPALITIES_BY_DEPARTMENT[dept] ?? [] : [];

  return (
    <form onSubmit={submit} className="card space-y-1">
      {err && <p className="notice-danger" role="alert">{err}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre completo" hint={kind === "found" ? "Nombre que la persona indica" : undefined}>
          <input className="input" required minLength={2} value={form.person_name} onChange={set("person_name")} autoComplete="name" />
        </Field>
        <Field label="Alias o apodo (opcional)">
          <input className="input" value={form.person_alias} onChange={set("person_alias")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Edad aproximada">
          <input className="input" type="number" min={0} max={120} value={form.approx_age} onChange={set("approx_age")} inputMode="numeric" />
        </Field>
        <Field label="Sexo (solo si es necesario)">
          <select className="select" value={form.sex} onChange={set("sex")}>
            <option value="">Prefiero no indicar</option>
            <option value="F">Femenino</option>
            <option value="M">Masculino</option>
            <option value="O">Otro</option>
          </select>
        </Field>
        <Field label="¿Persona menor de edad?">
          <select className="select" value={isMinor ? "yes" : "no"} onChange={(e) => setIsMinor(e.target.value === "yes")}>
            <option value="no">No</option>
            <option value="yes">Sí</option>
          </select>
        </Field>
      </div>

      {isMinor && (
        <p className="notice-danger text-sm">
          Protección especial de menores: se ocultará su ubicación detallada y datos sensibles en la vista pública.
          Este caso será revisado por moderadores con prioridad.
        </p>
      )}

      <PhotoUploader onUrl={setPhoto} label="Fotografía" hint="Ayuda a identificarla. Puedes omitirla si no es apropiado." />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Descripción física general">
          <textarea className="textarea" value={form.physical_description} onChange={set("physical_description")} />
        </Field>
        <Field label="Ropa que llevaba">
          <textarea className="textarea" value={form.clothing} onChange={set("clothing")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Departamento" hint={isMinor ? "Sin ubicación exacta: solo municipio" : undefined}>
          <select className="select" required value={dept} onChange={(e) => { setDept(e.target.value); setForm((f) => ({ ...f, municipality: "" })); }}>
            <option value="">Selecciona…</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Municipio">
          <input className="input" required list="munies" value={form.municipality} onChange={set("municipality")} />
          <datalist id="munies">{munies.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Última ubicación conocida">
          <input className="input" value={form.last_seen_location} onChange={set("last_seen_location")} placeholder="Ej: cerca al parque principal" />
        </Field>
        <Field label="Fecha y hora del último contacto">
          <input className="input" type="datetime-local" value={form.last_contact_at} onChange={set("last_contact_at")} />
        </Field>
      </div>

      <Field label="Información relevante">
        <textarea className="textarea" value={form.additional_info} onChange={set("additional_info")} />
      </Field>

      <h3 className="font-bold pt-2 border-t-2 border-line mt-4">Contacto del reporte (privado)</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Nombre del familiar/contacto">
          <input className="input" required minLength={2} value={form.reporter_name} onChange={set("reporter_name")} />
        </Field>
        <Field label="Teléfono o medio de contacto">
          <input className="input" type="tel" value={form.reporter_phone} onChange={set("reporter_phone")} placeholder="Solo visible para tu familia y moderadores" />
        </Field>
        <Field label="Relación con la persona">
          <input className="input" value={form.reporter_relation} onChange={set("reporter_relation")} placeholder="Ej: hermana, madre, vecina" />
        </Field>
      </div>

      <h3 className="font-bold pt-2 border-t-2 border-line mt-4">Reporte oficial (opcional)</h3>
      <p className="hint">Si ya reportaste ante una autoridad, anota el número. No afirmamos que el caso esté registrado oficialmente: eso solo ocurre con integración oficial verificable.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Número de reporte oficial">
          <input className="input" value={form.official_case_number} onChange={set("official_case_number")} />
        </Field>
        <Field label="Entidad ante la cual se reportó">
          <input className="input" value={form.official_entity} onChange={set("official_entity")} placeholder="Ej: Fiscalía, Policía, Medicina Legal" />
        </Field>
      </div>

      <label className="flex items-start gap-2 mt-4">
        <input type="checkbox" className="mt-1 w-5 h-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
        <span className="text-sm">
          Autorizo publicar los datos básicos del caso (nombre, municipio, foto si se autoriza) para facilitar la búsqueda.
          Entiendo que mis datos de contacto se tratan según la <a href="/privacidad" className="underline">política de privacidad</a> (Ley 1581 de 2012) y puedo revocar este consentimiento.
        </span>
      </label>
      <label className="flex items-start gap-2 mt-2">
        <input type="checkbox" className="mt-1 w-5 h-5" checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} />
        <span className="text-sm">Autorizo publicar la fotografía.</span>
      </label>

      <Button type="submit" variant="primary" className="w-full btn-lg mt-4" disabled={busy}>
        {busy ? "Creando reporte…" : kind === "missing" ? "Crear reporte de búsqueda" : kind === "found" ? "Registrar persona encontrada" : "Registrar persona a salvo"}
      </Button>
    </form>
  );
}
