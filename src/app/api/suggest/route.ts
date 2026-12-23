import { full, getIndex, search, suggest } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readQuery } from "@/lib/server/query";

export interface Suggestion {
  q: string;
  image: string | null;
  /** The lowest price in stock */
  price: number | null;
}

/** Photos and prices are a bonus, so only this long is spent on them. */
const BUDGET = 60;

export async function GET(req: Request) {
  if (limited(req, "suggest", 240)) return tooMany();
  const q = readQuery(Object.fromEntries(new URL(req.url).searchParams));
  if (q.length < 2) return Response.json([]);
  const ix = getIndex();
  const start = performance.now();
  const list = suggest(ix, q).map((text): Suggestion => {
    if (performance.now() - start > BUDGET) return { q: text, image: null, price: null };
    const cheapest = search(ix, text).hits.find((h) => h.inStock);
    const first = cheapest ? full(ix, cheapest) : null;
    return { q: text, image: first?.image ?? null, price: first?.price ?? null };
  });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=300" } });
}
