"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  cambiarVerificacion, revisarCoincidencia, crearEmergencia, cerrarEmergencia,
  cambiarRol, cambiarEstadoQr, relanzarMatchingGlobal, guardarConfig,
} from "@/actions/admin";
import { aprobarEvidencia } from "@/actions/evidence";
import { Button, Field } from "./ui";

function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setMsg(null);
    const res = await fn();
    setBusy(false);
    if (res.ok) {
      setMsg({ ok: true, text: "Listo." });
      router.refresh();
    } else {
      setMsg({ ok: false, text: res.error ?? "Error" });
    }
  };
  return { busy, msg, run };
}

function Msg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return <p className={`text-sm mt-2 ${msg.ok ? "text-safe font-semibold" : "text-danger"}`}>{msg.text}</p>;
}

export function VerifyForm({ caseId }: { caseId: string }) {
  const { busy, msg, run } = useAction();
  const [target, setTarget] = useState("COMMUNITY_REPORTED");
  const [note, setNote] = useState("");
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => cambiarVerificacion({ case_id: caseId, target: target as never, note })); }}>
      <Field label="Nuevo nivel de verificación">
        <select className="select" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="COMMUNITY_REPORTED">Reporte comunitario</option>
          <option value="PARTIALLY_VERIFIED">Parcialmente verificado</option>
          <option value="VERIFIED">Verificado</option>
          <option value="RESOLVED">Resuelto</option>
        </select>
      </Field>
      <Field label="Evidencia / nota">
        <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" disabled={busy}>{busy ? "…" : "Cambiar verificación"}</Button>
      <Msg msg={msg} />
    </form>
  );
}

export function MatchReviewForm({ matchId, a, b, score }: { matchId: string; a: string; b: string; score: number }) {
  const { busy, msg, run } = useAction();
  const [note, setNote] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink-soft">{a} ↔ {b} · <strong>{score}%</strong></span>
      <input className="input !min-h-9 !w-48" placeholder="Nota (opcional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button variant="secondary" className="!min-h-9" disabled={busy}
        onClick={() => run(() => revisarCoincidencia({ match_id: matchId, decision: "confirmed", note }))}>
        Confirmar
      </Button>
      <Button variant="ghost" className="!min-h-9" disabled={busy}
        onClick={() => run(() => revisarCoincidencia({ match_id: matchId, decision: "rejected", note }))}>
        Descartar
      </Button>
      <Msg msg={msg} />
    </div>
  );
}

export function EvidenceModerateForm({ evidenceId }: { evidenceId: string }) {
  const { busy, msg, run } = useAction();
  return (
    <div className="flex gap-2 mt-2">
      <Button variant="secondary" className="!min-h-9" disabled={busy}
        onClick={() => run(() => aprobarEvidencia({ evidence_id: evidenceId, decision: "approved" }))}>
        Aprobar
      </Button>
      <Button variant="ghost" className="!min-h-9" disabled={busy}
        onClick={() => run(() => aprobarEvidencia({ evidence_id: evidenceId, decision: "rejected", note: "Rechazado por moderador" }))}>
        Rechazar
      </Button>
      <Msg msg={msg} />
    </div>
  );
}

export function EmergencyForm() {
  const { busy, msg, run } = useAction();
  const [form, setForm] = useState({ name: "", kind: "otra", description: "", municipalities: "" });
  return (
    <form className="card space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(() => crearEmergencia({
        name: form.name, kind: form.kind as never,
        description: form.description || null,
        affected_municipalities: form.municipalities.split(",").map((m) => m.trim()).filter(Boolean),
      }));
      setForm({ name: "", kind: "otra", description: "", municipalities: "" });
    }}>
      <Field label="Nombre de la emergencia">
        <input className="input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Ej: Emergencia Colombia — Agosto 2026" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo">
          <select className="select" value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}>
            <option value="terremoto">Terremoto</option>
            <option value="inundacion">Inundación</option>
            <option value="deslizamiento">Deslizamiento</option>
            <option value="evento_masivo">Evento masivo</option>
            <option value="incendio">Incendio</option>
            <option value="otra">Otra emergencia</option>
          </select>
        </Field>
        <Field label="Municipios afectados (separados por coma)">
          <input className="input" value={form.municipalities} onChange={(e) => setForm((f) => ({ ...f, municipalities: e.target.value }))} />
        </Field>
      </div>
      <Field label="Descripción">
        <textarea className="textarea" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      </Field>
      <Button type="submit" variant="primary" disabled={busy}>{busy ? "…" : "Crear emergencia"}</Button>
      <Msg msg={msg} />
    </form>
  );
}

export function CloseEmergencyButton({ id }: { id: string }) {
  const { busy, msg, run } = useAction();
  return (
    <div>
      <Button variant="ghost" className="!min-h-9 text-sm" disabled={busy}
        onClick={() => run(() => cerrarEmergencia({ emergency_id: id }))}>
        Cerrar emergencia
      </Button>
      <Msg msg={msg} />
    </div>
  );
}

export function RoleForm({ userId, current }: { userId: string; current: string }) {
  const { busy, msg, run } = useAction();
  const [role, setRole] = useState(current);
  return (
    <form className="flex gap-2 items-center" onSubmit={(e) => {
      e.preventDefault();
      run(() => cambiarRol({ user_id: userId, role: role as never }));
    }}>
      <select className="select !min-h-9 !w-44" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="REPORTER">Reporter</option>
        <option value="FAMILY">Familia</option>
        <option value="VERIFIED_HELPER">Verificador</option>
        <option value="MODERATOR">Moderador</option>
      </select>
      <Button type="submit" variant="secondary" className="!min-h-9" disabled={busy || role === current}>Cambiar</Button>
      <Msg msg={msg} />
    </form>
  );
}

export function QrStateForm({ caseId, state }: { caseId: string; state: string }) {
  const { busy, msg, run } = useAction();
  return (
    <div className="flex flex-wrap gap-2">
      <span className="badge badge-amber">QR: {state}</span>
      {state !== "suspended" && (
        <Button variant="secondary" className="!min-h-9 text-sm" disabled={busy}
          onClick={() => run(() => cambiarEstadoQr({ case_id: caseId, state: "suspended" }))}>
          Suspender QR
        </Button>
      )}
      {state !== "revoked" && (
        <Button variant="danger" className="!min-h-9 text-sm" disabled={busy}
          onClick={() => run(() => cambiarEstadoQr({ case_id: caseId, state: "revoked" }))}>
          Revocar QR
        </Button>
      )}
      {state !== "active" && (
        <Button variant="ghost" className="!min-h-9 text-sm" disabled={busy}
          onClick={() => run(() => cambiarEstadoQr({ case_id: caseId, state: "active" }))}>
          Reactivar
        </Button>
      )}
      <Msg msg={msg} />
    </div>
  );
}

export function RelaunchButton() {
  const { busy, msg, run } = useAction();
  return (
    <div>
      <Button variant="secondary" disabled={busy}
        onClick={() => run(() => relanzarMatchingGlobal())}>
        {busy ? "Buscando coincidencias…" : "Relanzar matching global"}
      </Button>
      <Msg msg={msg} />
    </div>
  );
}

export function NoticeForm({ initial }: { initial: string }) {
  const { busy, msg, run } = useAction();
  const [text, setText] = useState(initial);
  return (
    <form className="card space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(() => guardarConfig({ key: "site_notice", value: { text } }));
    }}>
      <Field label="Aviso visible en el inicio" hint="Vacío = sin aviso. El aviso del RND siempre se muestra.">
        <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Button type="submit" variant="primary" disabled={busy}>{busy ? "…" : "Guardar aviso"}</Button>
      <Msg msg={msg} />
    </form>
  );
}
