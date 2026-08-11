"use server";

import { redirect } from "next/navigation";
import { qOne, q } from "@/lib/db";
import { loginSchema, registroSchema } from "@/lib/validators";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { setSessionCookie, clearSessionCookie } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import type { UserRow } from "@/lib/types";

async function ipHash(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return ip ? createHash("sha256").update(ip).digest("hex").slice(0, 24) : null;
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function registrar(input: {
  name: string; email: string; password: string; phone?: string | null;
}): Promise<ActionResult> {
  const parsed = registroSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const ip = await ipHash();
  if (!rateLimit(`reg:${parsed.data.email}`, 3, 60 * 60 * 1000)) {
    return { ok: false, error: "Demasiados intentos. Espera un momento." };
  }

  const existing = await qOne<UserRow>("select 1 as id from users where email = $1", [parsed.data.email.toLowerCase()]);
  if (existing) return { ok: false, error: "Ese correo ya está registrado" };

  const passwordHash = await hashPassword(parsed.data.password);
  const users = await q<UserRow>(
    `insert into users (email, password_hash, name, phone_private, role)
     values ($1, $2, $3, $4, 'REPORTER') returning *`,
    [parsed.data.email.toLowerCase(), passwordHash, parsed.data.name, parsed.data.phone ?? null],
  );
  const user = users[0];

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "user.register",
    entity: "user",
    entityId: user.id,
    ipHash: ip,
  });
  await q(
    `insert into consents (user_id, purpose, scope)
     values ($1, 'tratamiento_datos', '{"finalidad":"reunir familias en emergencias","base_legal":"Ley 1581 de 2012"}')`,
    [user.id],
  );

  await setSessionCookie({ sub: user.id, email: user.email, name: user.name, role: user.role });
  return { ok: true };
}

export async function iniciarSesion(input: { email: string; password: string }): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos" };

  const ip = await ipHash();
  if (!rateLimit(`login:${parsed.data.email}`, 8, 15 * 60 * 1000)) {
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  }

  const user = await qOne<UserRow>(
    "select * from users where email = $1 and deleted_at is null",
    [parsed.data.email.toLowerCase()],
  );
  // Respuesta idéntica para usuario inexistente o contraseña mala (anti-enumeración)
  if (!user || !(await verifyPassword(parsed.data.password, user.password_hash))) {
    return { ok: false, error: "Correo o contraseña incorrectos" };
  }

  await audit({
    actorUserId: user.id,
    actorRole: user.role,
    action: "user.login",
    entity: "user",
    entityId: user.id,
    ipHash: ip,
  });
  await setSessionCookie({ sub: user.id, email: user.email, name: user.name, role: user.role });
  return { ok: true };
}

export async function cerrarSesion(): Promise<void> {
  await clearSessionCookie();
  redirect("/");
}
