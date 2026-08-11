#!/usr/bin/env node
// Aplica schema.sql a la base (Neon). Uso: node scripts/apply-schema.mjs [DATABASE_URL]
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import pg from "pg";

// Carga .env.local si existe (sin dotenv)
if (existsSync(new URL("../.env.local", import.meta.url))) {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

// Admin ops usan rol propietario (DATABASE_URL_ADMIN) o la URL dada.
const url = process.env.DATABASE_URL_ADMIN ?? process.env.DATABASE_URL ?? process.argv[2];
if (!url) {
  console.error("Falta DATABASE_URL (env o argumento).");
  process.exit(1);
}

const sql = await readFile(new URL("../schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  console.log("Schema aplicado OK.");
} finally {
  await client.end();
}
