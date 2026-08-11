"use client";

import { useState } from "react";
import { vincularComoFamilia } from "@/actions/notifications";
import { Button } from "./ui";

export function FamilyLinkForm() {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await vincularComoFamilia({ case_token: token.trim().toUpperCase() });
    setBusy(false);
    if (res.ok) {
      setMsg({ ok: true, text: "Vinculado. Ahora recibes notificaciones y puedes gestionar el caso." });
      setToken("");
    } else {
      setMsg({ ok: false, text: res.error });
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <div className="flex-1 min-w-56">
        <label className="label" htmlFor="family-token">Código del caso (debajo del QR)</label>
        <input id="family-token" className="input font-mono uppercase" value={token}
          onChange={(e) => setToken(e.target.value.toUpperCase())} maxLength={10} placeholder="Ej: 8F42KQ9X" />
      </div>
      <Button type="submit" variant="secondary" disabled={busy || token.length < 6}>
        {busy ? "…" : "Vincular"}
      </Button>
      {msg && <p className={`w-full text-sm ${msg.ok ? "text-safe font-semibold" : "text-danger"}`}>{msg.text}</p>}
    </form>
  );
}
