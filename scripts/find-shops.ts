// Looks at a list of web addresses and writes down which ones are open Bahrain shops: what they run on,
// their currency, how many products they have and a few titles. A person then picks the good ones for src/lib/shops.json.
//   npx tsx scripts/find-shops.ts data/shops-to-check.tsv found.json
//   npx tsx scripts/find-shops.ts addresses.tsv found.json 3/12     (the third of twelve parts)
// It obeys robots.txt and opens a handful of pages per shop.

import { readFileSync, writeFileSync } from "node:fs";
import { decode } from "../src/lib/extract";
import { openAllowed } from "../src/lib/server/web";

interface Found {
  host: string;
  /** Category from the directory the address came from */
  group: string;
  /** What the shop runs on, or why it can not be used */
  feed: "shopify" | "woo" | "none";
  origin?: string;
  name?: string;
  title?: string;
  currency?: string;
  country?: string;
  /** Number of products. Shopify lists are counted up to 1,000. */
  n?: number;
  /** Products that cost something */
  priced?: number;
  types?: string[];
  sample?: string[];
  /** Whether the shop itself says it delivers to Bahrain */
  ships?: boolean;
  why?: string;
}

const [list, out, part] = process.argv.slice(2);
const [nth, parts] = (part ?? "1/1").split("/").map(Number);
const queue = readFileSync(list, "utf8").split("\n").filter((l, i) => l && i % parts === nth - 1).map((l) => l.split("\t"));
const found: Found[] = [];
const reason = (e: unknown) => String((e as Error).message).replace(/https?:\/\/\S+/g, "").trim().slice(0, 60);
/** Cuts a text without leaving half an emoji at the end. */
const cut = (s: string, n: number) => s.slice(0, n).replace(/[\ud800-\udbff]$/, "");
const spread = <T,>(all: T[], n: number) => all.filter((_, i) => i % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n);
const top = (words: string[]) => {
  const n = new Map<string, number>();
  for (const w of words) if (w) n.set(w, (n.get(w) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => decode(w));
};

/** Every Shopify shop has a small file that says its name, its currency, how much it sells and where it delivers. */
async function shopify(host: string, group: string): Promise<Found> {
  const f: Found = { host, group, feed: "none" };
  try {
    const page = await openAllowed(`https://${host}/meta.json`, 25_000);
    const origin = (f.origin = new URL(page.url).origin);
    const m = JSON.parse(page.body) as { name: string; description?: string; country: string; currency: string; published_products_count: number; ships_to_countries: string[] };
    Object.assign(f, { name: cut(decode(m.name), 60), title: cut(decode(m.description ?? ""), 160), country: m.country, currency: m.currency, n: m.published_products_count });
    f.ships = m.ships_to_countries.some((c) => c === "BH" || c === "*");
    if (!f.ships) return { ...f, why: "does not deliver to Bahrain" };
    if (f.n! < 5) return { ...f, why: "fewer than 5 products" };
    type P = { title: string; product_type: string; variants: { price: string }[] };
    const { products } = JSON.parse((await openAllowed(`${origin}/products.json?limit=60`, 40_000)).body) as { products: P[] };
    const cost = products.filter((p) => Number(p.variants[0]?.price) > 0);
    return { ...f, feed: "shopify", priced: cost.length, types: top(products.map((p) => p.product_type)), sample: spread(cost, 7).map((p) => `${cut(decode(p.title), 44)} = ${p.variants[0].price}`) };
  } catch (e) {
    return { ...f, why: reason(e) };
  }
}

async function look(host: string, group: string): Promise<Found> {
  const f: Found = { host, group, feed: "none" };
  let origin = `https://${host}`;
  try {
    const page = await openAllowed(origin, 25_000);
    origin = f.origin = new URL(page.url).origin;
    const meta = (name: string) => new RegExp(`<meta[^>]+property=["']${name}["'][^>]+content=["']([^"']+)`, "i").exec(page.body)?.[1];
    f.name = cut(decode(meta("og:site_name") ?? "").trim(), 60);
    f.title = cut(decode(/<title[^>]*>([^<]*)/i.exec(page.body)?.[1] ?? "").replace(/\s+/g, " ").trim(), 90);
    f.currency = /Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/.exec(page.body)?.[1];
    f.country = /Shopify\.country\s*=\s*"([A-Z]{2})"/.exec(page.body)?.[1];
  } catch (e) {
    return { ...f, why: reason(e) };
  }
  if (f.currency) {
    try {
      type P = { title: string; product_type: string; variants: { price: string }[] };
      const all: P[] = [];
      for (let page = 1; page <= 4; page++) {
        const { products } = JSON.parse((await openAllowed(`${origin}/products.json?limit=250&page=${page}`, 40_000)).body) as { products: P[] };
        all.push(...products);
        if (products.length < 250) break;
      }
      const cost = all.filter((p) => Number(p.variants[0]?.price) > 0);
      return { ...f, feed: "shopify", n: all.length, priced: cost.length, types: top(all.map((p) => p.product_type)), sample: spread(cost, 7).map((p) => `${cut(decode(p.title), 44)} = ${p.variants[0].price}`) };
    } catch (e) {
      return { ...f, why: reason(e) };
    }
  }
  try {
    type P = { name: string; categories?: { name: string }[]; prices: { price: string; currency_code: string; currency_minor_unit: number } };
    const { body, headers } = await openAllowed(`${origin}/wp-json/wc/store/v1/products?per_page=60`, 40_000);
    const all = JSON.parse(body) as P[];
    if (!Array.isArray(all)) throw new Error("no product list");
    const cost = all.filter((p) => Number(p.prices.price) > 0);
    return {
      ...f, feed: "woo", currency: all[0]?.prices.currency_code, n: Number(headers["x-wp-total"] ?? all.length), priced: cost.length,
      types: top(all.flatMap((p) => (p.categories ?? []).map((c) => c.name))),
      sample: spread(cost, 7).map((p) => `${cut(decode(p.name), 44)} = ${Number(p.prices.price) / 10 ** p.prices.currency_minor_unit}`),
    };
  } catch (e) {
    return { ...f, why: reason(e) };
  }
}

// One broken connection must not end the whole run.
process.on("uncaughtException", (e) => console.log(`lost a connection: ${reason(e)}`));

await Promise.all(
  Array.from({ length: 40 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) found.push(await (next[2] === "shopify" ? shopify : look)(next[0], next[1] ?? ""));
  }),
);
found.sort((a, b) => (a.host < b.host ? -1 : 1));
writeFileSync(out, `[\n${found.map((f) => JSON.stringify(f)).join(",\n")}\n]\n`);
console.log(`${found.length} addresses, ${found.filter((f) => f.feed !== "none").length} open shops, ${found.filter((f) => f.currency === "BHD" && f.priced).length} of them with prices in BHD`);
