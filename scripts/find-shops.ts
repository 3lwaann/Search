// Looks at a list of web addresses and writes down which ones are open Bahrain shops: what they run on,
// their currency, how many products they have and a few titles. A person then picks the good ones for src/lib/shops.json.
//   npx tsx scripts/find-shops.ts data/shops-to-check.tsv found.json
//   npx tsx scripts/find-shops.ts addresses.tsv found.json 3/12     (the third of twelve parts)
// It obeys robots.txt and opens a handful of pages per shop. An address can name the Bahrain part of a site: petzone.com/bh/en

import { readFileSync, writeFileSync } from "node:fs";
import { decode, extractPage, sitemapLinks } from "../src/lib/extract";
import { openAllowed, rulesFor } from "../src/lib/server/web";

interface Found {
  host: string;
  /** Category from the directory the address came from */
  group: string;
  /** What the shop runs on, or why it can not be used */
  feed: "shopify" | "woo" | "maps" | "none";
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
  /** For shops with their own system: the page lists that hold products, and how many addresses each has */
  maps?: string[];
  /** Example product addresses */
  links?: string[];
}

const [list, out, part] = process.argv.slice(2);
/** Only look at addresses with one of these words in them */
const ONLY = (process.env.ONLY ?? "").split(/\s+/).filter(Boolean);
const [nth, parts] = (part ?? "1/1").split("/").map(Number);
const queue = readFileSync(list, "utf8").split("\n").filter((l, i) => l && i % parts === nth - 1).map((l) => l.split("\t")).filter(([host]) => !ONLY.length || ONLY.some((w) => host.includes(w)));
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
    return maps(f, reason(e));
  }
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Shops with their own system. Most name a list of all their pages in robots.txt, for search engines.
 * This follows the lists that look like products, opens ten pages and sees whether they hold a name and a price.
 */
async function maps(f: Found, why: string): Promise<Found> {
  const origin = f.origin!;
  const end = Date.now() + 240_000;
  // Shops that sell in many countries have one list for each.
  const folder = /^\/(?:[a-z]{2,8}\/)?(?:bh|bahrain)(?:[-_][a-z]{2,8})?\/|^\/(?:[a-z]{2,8}[-_])(?:bh|bahrain)\//i;
  const area = { test: (path: string) => folder.test(path) || (/\.xml/i.test(path) && /(^|[/._-])(bh|bahrain)([/._-]|$)/i.test(path)) };
  const score = (u: string, list = true) => {
    // Only the folders of a page count. "summer-shopping-bag" is a name, not a folder.
    const path = u.replace(/^https?:\/\/[^/]+/, "").replace(list ? /$^/ : /[^/]*\/?$/, "") + (!list && /\/p\/?$|\/p\/[^/]+\/?$/.test(u) ? "product/" : "");
    return (/product|prod[-_]|item|pdp|goods|shop|listing/i.test(path) ? 4 : 0) + (area.test(path) ? 3 : 0) + (/(^|[/_-])en([/_-]|\b)/i.test(path) ? 1 : 0) - (/blog|categor|collection|brand|pages?[-_.]|image|news|post|[-_]tag|static|store-?loc|video|filter|agentic/i.test(path) ? 6 : 0);
  };
  try {
    const { sitemaps = [] } = await rulesFor(origin);
    const queue = sitemaps.length ? [...new Set(sitemaps)] : [`${origin}/sitemap.xml`];
    const seen = new Set<string>();
    const lists: { map: string; links: string[] }[] = [];
    while (queue.length && seen.size < 14 && Date.now() < end) {
      queue.sort((a, b) => score(b) - score(a));
      const map = queue.shift()!;
      if (seen.has(map)) continue;
      seen.add(map);
      const body = await openAllowed(map, 40_000).then((p) => p.body, () => "");
      const links = sitemapLinks(body);
      if (/<sitemapindex/i.test(body)) queue.push(...links.slice(0, 400));
      else if (links.length) lists.push({ map, links: links.filter((u) => !/\.(jpe?g|png|webp|gif|xml|pdf)$/i.test(u)) });
      await wait(500);
    }
    if (!lists.length) return { ...f, why: `${why}. No page lists` };
    // The home page and the category pages are short addresses. Products are most of the rest.
    const all = lists.sort((a, b) => score(b.map) - score(a.map) || b.links.length - a.links.length).flatMap((l) => l.links.map((u) => ({ u, s: score(u, false) + score(l.map) })));
    const best = all.reduce((n, x) => Math.max(n, x.s), -Infinity);
    const pool = all.filter((x) => x.s >= best - 1).map((x) => x.u);
    const sample: string[] = [];
    const links: string[] = [];
    let currency: string | undefined;
    let opened = 0;
    for (const u of spread(pool, 10)) {
      if (Date.now() > end) break;
      opened++;
      const page = await openAllowed(u, 40_000).then((p) => extractPage(p.body), () => null);
      links.push(u.slice(0, 160));
      if (page?.price) {
        currency ??= page.currency;
        sample.push(`${cut(page.title ?? "", 60)} = ${page.price} ${page.currency ?? "?"}${page.image ? "" : " (no picture)"}`);
      }
      await wait(1000);
    }
    const found = { maps: lists.map((l) => `${l.map} ${l.links.length}`), links, n: pool.length, sample };
    return sample.length ? { ...f, ...found, feed: "maps", currency, priced: Math.round((pool.length * sample.length) / opened) } : { ...f, ...found, why: `${why}. No prices in ${opened} pages` };
  } catch (e) {
    return { ...f, why: `${why}. ${reason(e)}` };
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
