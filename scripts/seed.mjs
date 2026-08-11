#!/usr/bin/env node
// Seed demo: admin + emergencia + 2 casos de ejemplo + QR + tokens.
// Uso: node scripts/seed.mjs [DATABASE_URL]
import pg from "pg";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

// Carga .env.local si existe (sin dotenv)
if (existsSync(new URL("../.env.local", import.meta.url))) {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

// Seed es admin: usa rol propietario (DATABASE_URL_ADMIN) o la URL dada.
const url = process.env.DATABASE_URL_ADMIN ?? process.env.DATABASE_URL ?? process.argv[2];
if (!url) {
  console.error("Falta DATABASE_URL (env o argumento).");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const adminPass = crypto.randomBytes(6).toString("base64url").slice(0, 12);
const hash = bcrypt.hashSync(adminPass, 10);

const { rows: [admin] } = await client.query(
  `insert into users (email, password_hash, name, role)
   values ('admin@encuentra.co', $1, 'Administración Encuentra', 'ADMIN')
   on conflict (email) do update set role = 'ADMIN', password_hash = excluded.password_hash
   returning id, email`,
  [hash],
);

const { rows: [emerg] } = await client.query(
  `insert into emergencies (slug, name, kind, description, affected_municipalities)
   values ('agosto-2026', 'Emergencia Colombia — Agosto 2026', 'otra',
           'Evento de referencia para demostración. No todos los casos están relacionados con este evento.',
           '{Cali, Bogotá, Medellín}')
   on conflict (slug) do update set name = excluded.name
   returning id`,
);

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function randomCode(length) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}
function hashToken(t) { return crypto.createHash("sha256").update(t).digest("hex"); }
function encryptToken(t) {
  const key = crypto.createHash("sha256").update(process.env.AUTH_SECRET ?? "seed-no-secret").digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(t, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}.${cipher.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}

const mkCase = async (c, reporterId) => {
  const { rows } = await client.query(
    `insert into cases (case_number, type, status, verification_status,
       person_name, person_alias, approx_age, sex, is_minor, physical_description, clothing,
       municipality, department, last_seen_location, last_contact_at,
       reporter_user_id, reporter_name, reporter_phone, reporter_relation, emergency_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
     on conflict (case_number) do nothing
     returning id, case_number`,
    [c.case_number, c.type, c.status, c.verification_status, c.person_name, c.person_alias,
     c.approx_age, c.sex, c.is_minor, c.physical_description, c.clothing,
     c.municipality, c.department, c.last_seen_location, c.last_contact_at,
     reporterId, c.reporter_name, c.reporter_phone, c.reporter_relation, emerg?.id],
  );
  const row = rows[0];
  if (row) {
    const token = randomCode(8);
    await client.query(
      `insert into qr_codes (case_id, token_hash, token_cipher, token_prefix, created_by)
       values ($1, $2, $3, $4, $5)`,
      [row.id, hashToken(token), encryptToken(token), token.slice(0, 4), reporterId],
    );
    console.log(`  QR ${row.case_number}: ${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/p/${token}`);
  }
  return row;
};

await mkCase({
  case_number: "CASE-2026-8F42K", type: "missing", status: "searching", verification_status: "COMMUNITY_REPORTED",
  person_name: "Juan Pérez", person_alias: "Juancho", approx_age: 34, sex: "M", is_minor: false,
  physical_description: "Contextura media, 1.75 m, cabello negro corto, cicatriz en ceja izquierda.",
  clothing: "Camisa azul clara y pantalón jean oscuro.",
  municipality: "Cali", department: "Valle del Cauca",
  last_seen_location: "Cerca al centro comercial, zona norte de Cali.",
  last_contact_at: new Date("2026-08-07T18:00:00Z"),
  reporter_name: "María Pérez", reporter_phone: "3000000000", reporter_relation: "Hermana",
}, admin.id);

await mkCase({
  case_number: "CASE-2026-9Q12X", type: "found", status: "found", verification_status: "VERIFIED",
  person_name: "Pedro Ramírez", person_alias: null, approx_age: 58, sex: "M", is_minor: false,
  physical_description: "Persona mayor, contextura delgada.",
  clothing: "Chaqueta café.",
  municipality: "Bogotá", department: "Cundinamarca",
  last_seen_location: "Estación de TransMilenio, Calle 26.",
  last_contact_at: new Date("2026-08-09T10:00:00Z"),
  reporter_name: "Comunidad — Punto de encuentro", reporter_phone: null, reporter_relation: null,
}, admin.id);

console.log(`Seed OK. Admin: admin@encuentra.co / ${adminPass}`);
await client.end();
