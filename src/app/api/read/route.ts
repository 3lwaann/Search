import { candidateLines } from "@/lib/read";
import { getIndex, search } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { queryWords } from "@/lib/text";

export interface Found {
  q: string;
  count: number;
  price: number | null;
}

/** Turns text read from a photo into searches that really find something. */
export async function POST(req: Request) {
  if (limited(req, "read", 30)) return tooMany();
  const text = (await req.text()).slice(0, 8000);
  const ix = getIndex();
  const found: (Found & { score: number })[] = [];
  const lines = candidateLines(text);
  // A box often splits the name over two lines, so neighbours are tried together as well.
  const tries = [...lines, ...lines.slice(1).map((l, i) => `${lines[i]} ${l}`)];
  for (const line of tries) {
    const words = queryWords(line).filter((w) => (ix.posts.get(w)?.length ?? 0) > 0 && (w.length > 1 || /\d/.test(w))).slice(0, 7);
    if (!words.some((w) => /[a-z\u0600-\u06ff]{3,}/.test(w))) continue;
    if (words.length < 2) continue;
    const q = words.join(" ");
    if (found.some((f) => f.q === q)) continue;
    const r = search(ix, q, { condition: "all" });
    if (r.ignored.length) continue;
    const count = r.hits.length + r.unpriced.length;
    if (!count) continue;
    found.push({ q, count, price: r.hits.find((h) => h.inStock)?.price ?? null, score: words.length + (words.some((w) => /\d/.test(w)) ? 1 : 0) });
  }
  found.sort((a, b) => b.score - a.score);
  // Drop a short name that is already inside a longer one.
  const kept = found.filter((f, i) => !found.slice(0, i).some((g) => f.q.split(" ").every((w) => g.q.split(" ").includes(w))));
  return Response.json(kept.slice(0, 8).map(({ q, count, price }) => ({ q, count, price })));
}
