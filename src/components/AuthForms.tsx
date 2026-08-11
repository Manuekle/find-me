"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { iniciarSesion, registrar } from "@/actions/auth";
import { Button, Card, Field } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", password: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await iniciarSesion(form);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    const next = searchParams.get("next");
    router.push(next && next.startsWith("/") ? next : "/perfil");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card">
      {err && <p className="notice-danger" role="alert">{err}</p>}
      <Field label="Correo electrónico">
        <input className="input" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} autoComplete="email" />
      </Field>
      <Field label="Contraseña">
        <input className="input" type="password" required value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} autoComplete="current-password" />
      </Field>
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </Button>
      <p className="mt-3 text-sm text-ink-soft text-center">
        ¿Nuevo? <a href="/registro" className="text-info underline underline-offset-2 font-semibold">Crea tu cuenta</a>
      </p>
    </form>
  );
}

export function RegistroForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await registrar(form);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    router.push("/perfil");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card">
      {err && <p className="notice-danger" role="alert">{err}</p>}
      <Field label="Nombre">
        <input className="input" required minLength={2} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoComplete="name" />
      </Field>
      <Field label="Correo electrónico">
        <input className="input" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} autoComplete="email" />
      </Field>
      <Field label="Contraseña" hint="Mínimo 10 caracteres">
        <input className="input" type="password" required minLength={10} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} autoComplete="new-password" />
      </Field>
      <Field label="Teléfono (opcional)">
        <input className="input" type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} autoComplete="tel" />
      </Field>
      <label className="flex items-start gap-2 mb-4">
        <input type="checkbox" required className="mt-1 w-5 h-5" />
        <span className="text-sm">
          Acepto los <a href="/terminos" className="underline">términos</a> y la <a href="/privacidad" className="underline">política de privacidad</a>
          (tratamiento de datos según Ley 1581 de 2012).
        </span>
      </label>
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>
        {busy ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
      <p className="mt-3 text-sm text-ink-soft text-center">
        ¿Ya tienes cuenta? <a href="/login" className="text-info underline underline-offset-2 font-semibold">Entra</a>
      </p>
    </form>
  );
}
