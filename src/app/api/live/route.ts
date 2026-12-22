import { getIndex } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readLive, toRead } from "@/lib/server/live";
import { find, readFilters, readQuery } from "@/lib/server/query";

export const maxDuration = 30;

/** Sends one JSON line for each item as its store answers. */
export async function GET(req: Request) {
  if (limited(req, "live", 20)) return tooMany();
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const ix = getIndex();
  const ids = toRead(ix, find(readQuery(p), readFilters(p)));
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(out) {
      let open = true;
      req.signal.addEventListener("abort", () => (open = false));
      await readLive(ix, ids, (hit) => {
        if (open) out.enqueue(encoder.encode(JSON.stringify(hit) + "\n"));
      });
      if (open) out.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
