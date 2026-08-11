import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pool?: Pool };
let pool: Pool | null = null;

function getPool(): Pool {
  if (globalForPg.__pool) return globalForPg.__pool;
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL no configurada. Copia .env.example a .env.local y define la conexión Neon.");
    }
    pool = new Pool({
      connectionString: url,
      ssl: { rejectUnauthorized: true },
      max: 10,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    });
    globalForPg.__pool = pool;
  }
  return pool;
}

export async function q<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await getPool().query(text, params as never[]);
  return res.rows as T[];
}

export async function qOne<T = any>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
