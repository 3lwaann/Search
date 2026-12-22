import { getIndex, toHit, type Index } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readLive } from "@/lib/server/live";
import { STORE } from "@/lib/stores";
import type { Hit } from "@/lib/types";

export const maxDuration = 30;

let byUrl: { ix: Index; map: Map<string, number> } | null = null;

/** Today's price for saved items. Only items already in the catalogue are looked up. */
export async function POST(req: Request) {
  if (limited(req, "check", 10)) return tooMany();
  const urls: unknown = await req.json().catch(() => null);
  if (!Array.isArray(urls)) return Response.json({ error: "Send a list of links." }, { status: 400 });
  const ix = getIndex();
  if (byUrl?.ix !== ix) byUrl = { ix, map: new Map(ix.rows.map((r, i) => [r.u, i])) };
  const ids = urls.slice(0, 40).flatMap((u) => (typeof u === "string" ? (byUrl!.map.get(u) ?? []) : []));
  const hits = new Map<number, Hit>(ids.map((i) => [i, toHit(ix.rows[i], i)]));
  const old = ids.filter((i) => STORE.get(ix.rows[i].s)?.access === "pages" && Date.now() / 60_000 - (ix.rows[i].at ?? 0) > 60);
  await readLive(ix, old, (h) => hits.set(Number(h.id), h));
  return Response.json([...hits.values()]);
}
