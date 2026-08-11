// Rate limiting en memoria (por instancia). Suficiente para MVP;
// en multi-instancia migrar a tabla Neon o Redis.

const buckets = new Map<string, { count: number; resetAt: number }>();

const CLEANUP_MS = 10 * 60 * 1000;
if (typeof setInterval !== "undefined" && process.env.NODE_ENV !== "test") {
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
  }, CLEANUP_MS).unref?.();
}

/** Devuelve true si la acción está permitida. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || cur.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= limit) return false;
  cur.count += 1;
  return true;
}

export function ipKey(ip: string | null | undefined, action: string): string {
  return `${action}:${ip ?? "unknown"}`;
}
