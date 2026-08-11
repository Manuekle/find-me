import { redirect } from "next/navigation";
import { ROLE_RANK, type Role } from "./constants";
import { readSessionCookie, verifySession, type SessionPayload } from "./session";
import { qOne } from "./db";
import type { UserRow } from "./types";

export async function getSession(): Promise<SessionPayload | null> {
  const token = await readSessionCookie();
  if (!token) return null;
  return verifySession(token);
}

/** Usuario autenticado o null (sin redirect). */
export async function getAuthUser(): Promise<UserRow | null> {
  const s = await getSession();
  if (!s) return null;
  return qOne<UserRow>("select * from users where id = $1 and deleted_at is null", [s.sub]);
}

export async function requireUser(): Promise<UserRow> {
  const s = await getSession();
  if (!s) redirect("/login?next=/perfil");
  const u = await qOne<UserRow>("select * from users where id = $1 and deleted_at is null", [s.sub]);
  if (!u) redirect("/login");
  return u;
}

export async function requireRole(min: Role): Promise<UserRow> {
  const s = await getSession();
  const user = await getAuthUser();
  if (!s || !user || ROLE_RANK[user.role] < ROLE_RANK[min]) {
    if (!s) redirect(`/login?next=/admin`);
    redirect("/"); // autenticado pero sin permiso: no enumerar qué existe
  }
  return user;
}

export function hasRole(user: UserRow, min: Role): boolean {
  return ROLE_RANK[user.role] >= ROLE_RANK[min];
}

export function isModerator(user: UserRow): boolean {
  return hasRole(user, "MODERATOR");
}

export function isAdmin(user: UserRow): boolean {
  return user.role === "ADMIN";
}
