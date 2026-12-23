import { readFileSync, writeFileSync } from "node:fs";
import { getIndex, search, full } from "../../src/lib/server/catalog";
import { normalize } from "../../src/lib/text";
const ix = getIndex(); const out: string[] = []; const S = process.argv[2]; const WANT = 110;
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// In these the name of the maker's model is the thing, so the search alone decides.
const BY_NAME = new Set("phone|tablet|laptop|tv|monitor|camera|camera lens|drone|smart watch|watch|headphones|earbuds|speaker|soundbar|game console|game controller|graphics card|perfume|car|power bank|building blocks|dates|book|toy car|baby clothes|sneakers".split("|"));
const one = (w: string) => w.replace(/(?<=[a-z]{3})(?:es(?=$)(?<=(?:sh|ch|x)es)|s)$/, "");
const FILL = /^(\d.*|xl|xxl|l|m|s|xs|black|white|blue|red|green|grey|gray|brown|beige|pink|navy|gold|silver|cream|ivory|natural|large|small|medium|men|women|mens|womens|kids|unisex|set|pack|pcs|piece|pieces|of|new|size|color|colour|oak|walnut|a|the|and|yellow|purple|orange|clear|multi|multicolor|pair|only)$/;
/** The thing a title is about stands at the end of its first part: "Folding Umbrella, Black", not "Umbrella Print Dress". */
const about = (title: string, noun: string) => title.toLowerCase().split(/\s[-–—|:]\s|[|,(–—:/]|\bwith\b|\bfor\b|\bby\b|\bin\b|\bfrom\b|\bw\//).slice(0, 2).some((part) => { const w = normalize(part).split(" ").filter(Boolean); while (w.length > 1 && FILL.test(w[w.length - 1])) w.pop(); return one(w[w.length - 1] ?? "") === noun; });
const few: string[] = [];
for (const line of readFileSync(`${S}/kinds.txt`, "utf8").split("\n").filter(Boolean)) {
  const [name, , qs] = line.split("|"); const list = qs.split(";"); const seen = new Set<string>(); let n = 0; let strict = 0;
  const found = list.map((q) => { const r = search(ix, q, { region: "all" as never, sort: "relevance", condition: "all" }); return r.corrected || r.ignored.length ? [] : r.hits.filter((h) => h.tier === "match").sort((a, b) => hash(a.store + a.i) - hash(b.store + b.i)); });
  const per = new Map<string, number>();
  for (const pass of BY_NAME.has(name) ? [{ cap: 5, near: false }, { cap: 40, near: false }] : [{ cap: 5, near: true }, { cap: 40, near: true }, { cap: 6, near: false }]) {
    if (n >= (pass.cap === 5 ? WANT : pass.near || BY_NAME.has(name) ? 60 : 25)) break;
    list.forEach((q, qi) => {
      const noun = one(normalize(q).split(" ").at(-1)!); let got = 0; const want = Math.ceil(WANT / list.length) * 1.3;
      for (const h of found[qi]) {
        if (got >= want || n >= WANT) break;
        if ((per.get(h.store) ?? 0) >= pass.cap) continue;
        const x = full(ix, h) as unknown as { image?: string; title: string }; const url = x.image;
        if (!url || !/cdn\.shopify\.com|cdn\.ourshopee\.com|www\.ikea\.com/.test(url) || seen.has(url)) continue;
        if (pass.near && !about(x.title, noun)) continue;
        seen.add(url); per.set(h.store, (per.get(h.store) ?? 0) + 1); got++; n++; if (pass.near) strict++;
        out.push([name, h.store, url, x.title.replace(/\s+/g, " ")].join("\t"));
      }
    });
  }
  if (n < 45 || (!BY_NAME.has(name) && strict < n * 0.7)) few.push(`${name} ${strict}/${n}`);
}
writeFileSync(`${S}/photos.tsv`, out.join("\n")); console.log(out.length, "photos; few:", few.join(", "));
