"use client";

import { useEffect, useState } from "react";
import { savePushSubscription, removePushSubscription } from "@/actions/push";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

type State = "loading" | "unsupported" | "off" | "on";

export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setState(sub ? "on" : "off"))
      .catch(() => setState("unsupported"));
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      if (state === "off") {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setBusy(false);
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "") as BufferSource,
        });
        const res = await savePushSubscription({
          endpoint: sub.endpoint,
          keys: { p256dh: btoa(String.fromCharCode(...new Uint8Array(sub.getKey("p256dh")!))), auth: btoa(String.fromCharCode(...new Uint8Array(sub.getKey("auth")!))) },
        });
        setState(res.ok ? "on" : "off");
      } else {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
        await removePushSubscription(sub?.endpoint ?? "");
        setState("off");
      }
    } catch (e) {
      console.error("push toggle:", e);
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") return <p className="text-sm text-ink-soft">Verificando notificaciones…</p>;
  if (state === "unsupported")
    return <p className="text-sm text-ink-soft">Tu navegador no soporta notificaciones push.</p>;

  return (
    <button type="button" onClick={toggle} disabled={busy} className="btn btn-secondary" aria-pressed={state === "on"}>
      {busy ? "Procesando…" : state === "on" ? "🔔 Desactivar notificaciones" : "🔕 Activar notificaciones"}
    </button>
  );
}
