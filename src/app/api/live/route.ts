import { getIndex } from "@/lib/server/catalog";
import { ebayOn, searchEbay } from "@/lib/server/ebay";
import { limited, tooMany } from "@/lib/server/limit";
import { readLive, toRead } from "@/lib/server/live";
import type { Hit } from "@/lib/types";
import { find, readFilters, readQuery } from "@/lib/server/query";

export const maxDuration = 30;

/** Sends one JSON line for each item as its store answers. */
export async function GET(req: Request) {
  if (limited(req, "live", 20)) return tooMany();
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const ix = getIndex();
  const q = readQuery(p);
  const filters = readFilters(p);
  const found = find(q, filters);
  const ids = toRead(ix, found);
  const withEbay = ebayOn() && (found.region === "all" || found.region === "world") && (!filters.store || filters.store === "ebay");
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(out) {
      let open = true;
      req.signal.addEventListener("abort", () => (open = false));
      const send = (hit: Hit) => {
        if (open) out.enqueue(encoder.encode(JSON.stringify(hit) + "\n"));
      };
      await Promise.all([
        readLive(ix, ids, send),
        withEbay && searchEbay(found.corrected ?? q, filters.condition).then((hits) => hits.forEach(send), (e: Error) => console.error(e.message)),
      ]);
      if (open) out.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
