import { getIndex, toHit } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readLive } from "@/lib/server/live";
import { STORE } from "@/lib/stores";
import type { Hit } from "@/lib/types";

export const maxDuration = 30;

/** Today's price for saved items. Only items already in the catalogue are looked up. */
export async function POST(req: Request) {
  if (limited(req, "check", 10)) return tooMany();
  const urls: unknown = await req.json().catch(() => null);
  if (!Array.isArray(urls)) return Response.json({ error: "Send a list of links." }, { status: 400 });
  const ix = getIndex();
  const ids = urls.slice(0, 40).flatMap((u) => (typeof u === "string" ? (ix.byUrl(u) ?? []) : []));
  const hits = new Map<number, Hit>(ids.map((i) => [i, toHit(ix.row(i), i)]));
  const old = ids.filter((i) => STORE.get(ix.store(i))?.access === "pages" && Date.now() / 60_000 - (ix.row(i).at ?? 0) > 60);
  await readLive(ix, old, (h) => hits.set(Number(h.id), h));
  return Response.json([...hits.values()]);
}
