// Notificaciones in-app + email por proveedor configurable.
// Las notificaciones NUNCA incluyen datos sensibles completos
// (sin teléfonos, sin documentos, sin direcciones).

import { q } from "./db";
import nodemailer from "nodemailer";
import { sendPush } from "./push";

export type NotifKind =
  | "case_updated"
  | "case_safe"
  | "possible_match"
  | "qr_scanned"
  | "case_closed"
  | "evidence_added"
  | "verification_changed"
  | "system";

export interface NotifInput {
  userId: string;
  caseId?: string | null;
  kind: NotifKind;
  title: string;
  body: string;
}

export async function notifyUser(n: NotifInput): Promise<void> {
  await q(
    `insert into notifications (user_id, case_id, kind, title, body) values ($1, $2, $3, $4, $5)`,
    [n.userId, n.caseId ?? null, n.kind, n.title, n.body],
  );
  sendPush(n.userId, n.title, n.body, n.caseId ? "/perfil" : "/perfil").catch(() => {});
  await sendEmail(n.userId, n.title, n.body);
}

/** Notifica a familia autorizada + reportero del caso. */
export async function notifyCaseStakeholders(caseId: string, n: Omit<NotifInput, "userId">): Promise<void> {
  const rows = await q<{ user_id: string }>(
    `select distinct user_id from (
       select reporter_user_id as user_id from cases where id = $1 and reporter_user_id is not null
       union
       select user_id from case_family where case_id = $1 and notify
     ) t`,
    [caseId],
  );
  for (const r of rows) {
    await notifyUser({ ...n, userId: r.user_id, caseId });
  }
}

async function sendEmail(userId: string, title: string, body: string): Promise<void> {
  const user = await q<{ email: string }>("select email from users where id = $1", [userId]);
  if (!user[0]) return;

  const provider = process.env.EMAIL_PROVIDER ?? "log";
  if (process.env.NODE_ENV === "production" && provider === "log") {
    console.warn("[email] PRODUCCIÓN sin proveedor de email: notificaciones solo en log. Configura EMAIL_PROVIDER=resend|smtp.");
  }
  if (provider === "resend" && process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? "Encuentra <notificaciones@encuentra.co>",
          to: [user[0].email],
          subject: title,
          text: body,
        }),
      });
      if (!res.ok) console.error("[email] fallo Resend:", res.status);
    } catch (e) {
      console.error("[email] error:", e);
    }
    return;
  }
  if (provider === "smtp") {
    const from = process.env.EMAIL_FROM ?? `Encuentra <${process.env.SMTP_USER ?? "notificaciones@encuentra.co"}>`;
    const host = process.env.SMTP_HOST;
    if (!host) {
      console.error("[email] EMAIL_PROVIDER=smtp sin SMTP_HOST configurado.");
      return;
    }
    const port = Number(process.env.SMTP_PORT ?? (process.env.SMTP_SECURE === "true" ? 465 : 587));
    try {
      const t = nodemailer.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === "true" || port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
          : undefined,
      });
      await t.sendMail({ from, to: user[0].email, subject: title, text: body });
    } catch (e) {
      console.error("[email] fallo SMTP:", e);
    }
    return;
  }
  console.log(`[email:log] → ${user[0].email} | ${title} | ${body}`);
}
