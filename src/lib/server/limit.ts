import "server-only";

const seen = new Map<string, { n: number; until: number }>();

/** True when this visitor has made too many requests in the last minute. */
export function limited(req: Request, name: string, perMinute: number): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${name} ${ip}`;
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const e = seen.get(key);
  if (!e || e.until < now) {
    seen.set(key, { n: 1, until: now + 60_000 });
    return false;
  }
  return ++e.n > perMinute;
}

export const tooMany = () => Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
