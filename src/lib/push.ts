// Web push (sin cuentas externas: VAPID local + push services del navegador).
import webpush from "web-push";
import { q } from "./db";

function vapidConfigured(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export async function sendPush(userId: string, title: string, body: string, url: string): Promise<void> {
  if (!vapidConfigured()) return;
  const rows = await q<{ endpoint: string; keys: { p256dh: string; auth: string } }>(
    "select endpoint, keys from push_subscriptions where user_id = $1",
    [userId],
  );
  if (rows.length === 0) return;

  webpush.setVapidDetails(
    process.env.CONTACT_EMAIL ?? "mailto:admin@encuentra.co",
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );

  const payload = JSON.stringify({ title, body, url });
  for (const sub of rows) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 410 || code === 404) {
        // Suscripción muerta: limpiar
        await q("delete from push_subscriptions where endpoint = $1", [sub.endpoint]);
      } else {
        console.error("[push] error:", code ?? (e as Error).message);
      }
    }
  }
}
