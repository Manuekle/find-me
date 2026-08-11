"use server";

import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export async function savePushSubscription(sub: PushSubscriptionInput): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = await requireUser();
    if (!sub?.endpoint?.startsWith("https://")) return { ok: false, error: "Endpoint inválido" };
    if (!sub.keys?.p256dh || !sub.keys?.auth) return { ok: false, error: "Claves inválidas" };
    if (sub.endpoint.length > 1000 || sub.keys.p256dh.length > 500 || sub.keys.auth.length > 500) {
      return { ok: false, error: "Datos demasiado grandes" };
    }
    await q(
      `insert into push_subscriptions (user_id, endpoint, keys) values ($1, $2, $3)
       on conflict (endpoint) do update set user_id = excluded.user_id, keys = excluded.keys`,
      [user.id, sub.endpoint, JSON.stringify(sub.keys)],
    );
    return { ok: true };
  } catch (e) {
    console.error("[push] save error:", e);
    return { ok: false, error: "No se pudo guardar la suscripción" };
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  try {
    const user = await requireUser();
    await q("delete from push_subscriptions where endpoint = $1 and user_id = $2", [endpoint, user.id]);
  } catch {
    // sin sesión: nada que limpiar
  }
}
