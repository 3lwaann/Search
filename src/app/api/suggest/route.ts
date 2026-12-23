import { getIndex, glance, suggest } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readQuery } from "@/lib/server/query";

export interface Suggestion {
  q: string;
  image: string | null;
  /** The lowest price in stock */
  price: number | null;
}

/** Most photos and prices were worked out with the index. Only this long is spent on the others. */
const BUDGET = 60;

export async function GET(req: Request) {
  if (limited(req, "suggest", 240)) return tooMany();
  const q = readQuery(Object.fromEntries(new URL(req.url).searchParams));
  if (q.length < 2) return Response.json([]);
  const ix = getIndex();
  const start = performance.now();
  const list = suggest(ix, q).map(([text, , price, image]): Suggestion => {
    if (price !== undefined) return { q: text, image: image ?? null, price };
    if (performance.now() - start > BUDGET) return { q: text, image: null, price: null };
    const seen = glance(ix, text);
    return { q: text, image: seen.image, price: seen.price };
  });
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=300" } });
}
