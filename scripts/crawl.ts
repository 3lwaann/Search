// Builds data/catalog.jsonl.gz from the stores that allow it.
//   npm run crawl                      refresh every store
//   npm run crawl -- extra kewalram    refresh only these
//   npm run crawl -- shops             refresh only the small shops in src/lib/shops.ts
//   npm run crawl -- new               read only the shops that have never been read
//   PAGES=500 npm run crawl            read at most 500 product pages per store (default 400)
// The crawler obeys robots.txt, opens at most two pages at a time per store, and skips stores that refuse it.

import { decode, extractPage, parseAmount, sitemapLinks, titleFromSlug } from "../src/lib/extract";
import { readLines, writeLines } from "../src/lib/server/file";
import { openAllowed, PageError, rulesFor, type Page } from "../src/lib/server/web";
import { isUsed } from "../src/lib/match";
import { pageTitle, tidy } from "../src/lib/tidy";
import { setRates, toBhd, type Rates } from "../src/lib/money";
import { OWN_SHOPS, SHOPS } from "../src/lib/shops";
import { STORE } from "../src/lib/stores";
import { adDays } from "../src/lib/posted";
import type { Row } from "../src/lib/types";

const FILE = process.env.CATALOG_FILE ?? "data/catalog.jsonl.gz";
const PAGES = Number(process.env.PAGES ?? 400);
const now = () => Math.floor(Date.now() / 60_000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Milliseconds between pages for stores that refuse faster visits. */
const gaps = new Map([["https://www.jalilaperfumes.com", 1500]]);
const nextSlot = new Map<string, number>();

/** Thousands of small shops live on Shopify's machines, which count visits to all of them together. So they wait in one line too. */
const shared = new Set<string>();
const line = { gap: 230, next: 0, rest: 0, calm: 0 };
async function sharedTurn() {
  do {
    const slot = Math.max(Date.now(), line.next, line.rest);
    line.next = slot + line.gap;
    await sleep(slot - Date.now());
  } while (Date.now() < line.rest);
}
/** Too many visits: everyone in the line rests for a minute, and it moves slower afterwards. */
function slowDown() {
  if (Date.now() < line.rest) return;
  line.rest = Date.now() + 60_000;
  line.gap = Math.min(line.gap * 1.4, 2000);
  line.calm = 0;
  console.log(`too many visits: resting a minute, then one visit every ${Math.round(line.gap)} ms`);
}

/** Opens a page after waiting for this store's turn. */
async function get(url: string): Promise<Page> {
  const { origin } = new URL(url);
  const together = shared.has(origin);
  for (let go = 1; ; go++) {
    try {
      if (together) await sharedTurn();
      const { delaySeconds } = await rulesFor(origin);
      const gap = Math.max(gaps.get(origin) ?? 350, delaySeconds * 1000);
      const slot = Math.max(Date.now(), nextSlot.get(origin) ?? 0);
      nextSlot.set(origin, slot + gap);
      await sleep(slot - Date.now());
      if (together) await sharedTurn();
      const page = await openAllowed(url);
      if (together && ++line.calm % 400 === 0) line.gap = Math.max(line.gap * 0.93, 200);
      return page;
    } catch (e) {
      const status = e instanceof PageError ? e.status : 0;
      if (status && status < 500 && status !== 429) throw e;
      if (go >= (status === 429 ? 5 : 2)) throw e;
      if (status === 429 && together) slowDown();
      else await sleep(status === 429 ? 45_000 : 3000);
    }
  }
}

// ---------- stores with a full feed ----------

/** Reads at most `pages` lists of `per` products. `stocked` leaves out what is sold out, `options` is how many prices one product can have. */
async function shopify(s: string, origin: string, { brand = "", pages = 60, per = 250, stocked = false, options = 1000 } = {}): Promise<Row[]> {
  const rows: Row[] = [];
  shared.add(origin);
  // The product list has no currency in it, and some shops change it by country. Their home page says which one it is.
  const cur = /Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/.exec((await get(origin)).body)?.[1];
  if (!cur) throw new Error("no currency on the home page");
  for (let page = 1; page <= pages; page++) {
    const { products } = JSON.parse((await get(`${origin}/products.json?limit=${per}&page=${page}`)).body) as { products: ShopifyProduct[] };
    for (const p of products) {
      // One row for each price-changing option, so sizes and colours at the same price do not repeat.
      const byPrice = new Map<string, ShopifyVariant[]>();
      for (const v of p.variants) byPrice.set(v.price, [...(byPrice.get(v.price) ?? []), v]);
      for (const [price, group] of [...byPrice].slice(0, options)) {
        const amount = parseAmount(price);
        if (amount === null) continue;
        const v = group.find((x) => x.available) ?? group[0];
        if (stocked && !v.available) continue;
        const label = byPrice.size > 1 && v.title !== "Default Title" ? `, ${shopifyLabel(v.title)}` : "";
        const was = parseAmount(v.compare_at_price);
        rows.push({
          s,
          u: `${origin}/products/${p.handle}${byPrice.size > 1 ? `?variant=${v.id}` : ""}`,
          t: named(decode(p.title), brand) + label,
          p: amount,
          ...(cur !== "BHD" ? { cur } : {}),
          ...(was && was > amount ? { o: was } : {}),
          ...(p.images[0] ? { i: p.images[0].src } : {}),
          c: [p.vendor, p.product_type].filter(Boolean).join(" "),
          k: group.some((x) => x.available) ? 1 : 0,
          at: now(),
        });
      }
    }
    if (products.length < per) break;
  }
  return rows;
}
/** "SWEET OUDH" from Ajmal becomes "Ajmal Sweet Oudh". */
function named(title: string, brand: string): string {
  const calm = title === title.toUpperCase() && brand ? title.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(Edp|Edt|Ml|Ltd)\b/g, (w) => (w === "Ml" ? "ml" : w.toUpperCase())) : title;
  return brand && !calm.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${calm}` : calm;
}
/** "8588973 / UK 7 EU41 / black" becomes "UK 7 EU41, black": stock numbers mean nothing to a buyer. */
const shopifyLabel = (title: string) => title.split(" / ").filter((x) => !/^\d{5,}$/.test(x.trim())).map((x) => x.replace(/\s+/g, " ")).join(", ");
interface ShopifyVariant { id: number; title: string; price: string; compare_at_price: string | null; available: boolean }
interface ShopifyProduct { title: string; handle: string; vendor: string; product_type: string; variants: ShopifyVariant[]; images: { src: string }[] }

interface WooItem {
  id: number; name: string; parent: number; type: string; variation: string; permalink: string; is_in_stock: boolean;
  prices: { price: string; regular_price: string; currency_code: string; currency_minor_unit: number };
  images: { src: string; thumbnail: string }[]; categories?: { name: string }[]; brands?: { name: string }[];
}

async function woo(s: string, origin: string): Promise<Row[]> {
  const list = async (query: string) => {
    const all: WooItem[] = [];
    for (let page = 1; page <= 200; page++) {
      const { body, headers } = await get(`${origin}/wp-json/wc/store/v1/products?per_page=100&page=${page}${query}`);
      all.push(...(JSON.parse(body) as WooItem[]));
      if (page >= Number(headers["x-wp-totalpages"] ?? 1)) break;
    }
    return all;
  };
  const products = await list("");
  const variations = await list("&type=variation");
  const byParent = new Map<number, WooItem[]>();
  for (const v of variations) byParent.set(v.parent, [...(byParent.get(v.parent) ?? []), v]);

  const rows: Row[] = [];
  for (const p of products) {
    const options = byParent.get(p.id) ?? [];
    const groups = new Map<string, WooItem>();
    for (const v of options) {
      const label = wooLabel(v.variation);
      const key = `${v.prices.price} ${label}`;
      if (!groups.has(key) || (v.is_in_stock && !groups.get(key)!.is_in_stock)) groups.set(key, v);
    }
    const items: [WooItem, string][] = groups.size ? [...groups.values()].map((v) => [v, wooLabel(v.variation)]) : [[p, ""]];
    for (const [v, label] of items) {
      const unit = 10 ** v.prices.currency_minor_unit;
      const price = Number(v.prices.price) / unit;
      if (!(price > 0)) continue;
      const was = Number(v.prices.regular_price) / unit;
      let title = decode(p.name).replace(/[,\s]+$/, "");
      // Some titles carry one storage size while the option carries another. The option is right.
      if (/\d+\s?(GB|TB)/i.test(label)) title = title.replace(/\s*\b\d+\s?(GB|TB)\b/gi, "");
      rows.push({
        s,
        u: v.permalink,
        t: title + (label ? `, ${label}` : ""),
        p: price,
        ...(v.prices.currency_code !== "BHD" ? { cur: v.prices.currency_code } : {}),
        ...(was > price ? { o: was } : {}),
        ...((v.images[0] ?? p.images[0]) ? { i: (v.images[0] ?? p.images[0]).thumbnail || (v.images[0] ?? p.images[0]).src } : {}),
        c: [...(p.brands ?? []), ...(p.categories ?? [])].map((x) => decode(x.name)).slice(0, 4).join(" "),
        k: v.is_in_stock ? 1 : 0,
        at: now(),
      });
    }
  }
  return rows;
}

/** "Color: Black, Capacity: 256-gb" becomes "256GB". Colours are dropped because they rarely change the price. */
function wooLabel(variation: string): string {
  return variation
    .split(/,\s*/)
    .map((part) => /^([^:]+):\s*(.*)$/.exec(part))
    .filter((m): m is RegExpExecArray => !!m && !/colou?r/i.test(m[1]))
    .map(([, name, value]) => {
      const v = value.replace(/^(\d+)[-\s]?(gb|tb)$/i, (_, n, u) => n + u.toUpperCase());
      return /storage|capacity/i.test(name) && /^\d+$/.test(v) ? `${v}${Number(v) < 10 ? "TB" : "GB"}` : v.replace(/-/g, " ");
    })
    .join(", ");
}

// ---------- stores with a product list, read page by page ----------

interface PageStore {
  sitemaps?: () => Promise<string[]>;
  /** Product links from the store's own list pages, for stores whose sitemap leaves them out. */
  links?: () => Promise<string[]>;
  /** The days its ads were put online, by ad number, from its page list. */
  days?: (xml: string) => Map<number, number>;
  /** Takes the shop's own name out of a title. */
  title?: (t: string) => string;
  /** Turns a product link into a first title, or null to skip the link. */
  row: (url: string) => { t: string; c?: string } | null;
  used?: true;
  /** Never open more pages than this in one run. For very large stores with heavy pages. */
  pages?: number;
  /** Most products to keep. Ones with a price are kept first, then the newest. */
  keep?: number;
  /** Only keep what has a price. Pages without one are looked at again after three weeks. */
  priced?: true;
  /** Put in front of names, for shops that sell one brand and leave it out. */
  brand?: string;
}

const nested = async (index: string, keep: RegExp) => sitemapLinks((await get(index)).body).filter((u) => keep.test(u));

const PAGE_STORES: Record<string, PageStore> = {
  extra: {
    sitemaps: () => nested("https://www.extra.com/en-bh/sitemap.xml", /\/Product-en/),
    row: (u) => {
      const m = /en-bh\/(?:([^/]+)\/)?(?:([^/]+)\/)?(?:([^/]+)\/)?([^/]+)\/p\/\w+$/.exec(u);
      return m && { t: titleFromSlug(m[4]), c: [m[1], m[2], m[3]].filter(Boolean).join(" ").replace(/-/g, " ") };
    },
  },
  ourshopee: {
    sitemaps: () => nested("https://ourshopee.com/sitemap-index.xml", /products-bh/),
    row: (u) => { const m = /bahrain-en\/([^/]+)\/\w+\/p\/?$/.exec(u); return m && { t: titleFromSlug(m[1]) }; },
  },
  danube: {
    sitemaps: () => nested("https://www.danubehome.com/bh/en/sitemap.xml", /product_sitemap/),
    row: (u) => { const m = /\/p\/(.+?)-\d{8,}$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "home furniture" }; },
    pages: 5000,
  },
  gravity: {
    sitemaps: () => nested("https://gamesgravity.net/sitemap_index.xml", /product-sitemap/),
    row: (u) => { const m = /\/product\/([^/]+)\/$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "pc gaming" }; },
  },
  jalila: {
    sitemaps: async () => ["https://www.jalilaperfumes.com/sitemap.xml"],
    row: (u) => (/product-details\.php\?id=\d+$/.test(u) ? { t: "", c: "perfume" } : null),
  },
  asas: {
    sitemaps: async () => ["https://asasonline.net/sitemap-products.xml"],
    row: (u) => { const m = /\/products\/([^/?]+)$/.exec(u); return m && { t: titleFromSlug(m[1]) }; },
  },
  iherb: {
    sitemaps: () => nested("https://www.iherb.com/sitemap_index.xml", /\/products-/),
    row: (u) => { const m = /\/pr\/([^/]+)\/\d+$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "health" }; },
    pages: 5000,
  },
  bahcar: {
    sitemaps: async () => ["https://www.bahcar.com/sitemap.xml"],
    row: (u) => { const m = /com\/car-details\/\d+\/(.+?)(?:-details)?$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "car" }; },
    days: adDays,
    used: true,
  },
  icartea: {
    // Its robots.txt closes the numbered list pages, so the brand and model pages are used.
    links: async () => {
      const lists = ["https://bahrain.icartea.com/en/used-cars"];
      const brands = sitemapLinks((await get("https://bahrain.icartea.com/used-cars-brand/sitemap.xml")).body).filter((u) => u.includes("/en/"));
      lists.push(...brands);
      const found = new Set<string>();
      for (const list of new Set(lists)) {
        const body = await get(list).then((p) => p.body, () => "");
        for (const m of body.matchAll(/https:\/\/bahrain\.icartea\.com\/en\/used-cars\/[\w-]+\/[\w-]+\/[\w-]+-\d+(?=")/g)) found.add(m[0]);
      }
      return [...found];
    },
    row: (u) => ({ t: titleFromSlug(u.split("/").at(-1)!.replace(/-\d+$/, "")), c: "car" }),
    used: true,
  },
  ikea: {
    sitemaps: () => nested("https://www.ikea.com/sitemaps/sitemap.xml", /prod-en-BH_/),
    row: (u) => { const m = /\/bh\/en\/p\/(.+)-s?\d{8}\/$/.exec(u); return m && { t: `IKEA ${titleFromSlug(m[1])}`, c: "home furniture" }; },
    brand: "IKEA",
    pages: 6000,
  },
  mumzworld: {
    sitemaps: () => nested("https://www.mumzworld.com/media/sitemaps/bh-en/sitemap_index.xml", /sitemap_product_/),
    row: (u) => { const m = /\/bh-en\/([^/]+)$/.exec(u); return m && { t: titleFromSlug(m[1].replace(/(-[a-z]*\d[a-z\d]{4,}|-config)+$/, "")), c: "baby toys" }; },
    pages: 5000,
    keep: 12000,
  },
  matalan: {
    links: async () => {
      // The list names the address without "www", which only redirects.
      const www = (u: string) => u.replace("//matalanme.com", "//www.matalanme.com");
      const maps = await nested("https://www.matalanme.com/bh_en/matalan_bh_en_sitemap.xml", /sitemap-product/);
      const found: string[] = [];
      for (const map of maps) found.push(...sitemapLinks((await get(www(map))).body).map(www));
      return found;
    },
    row: (u) => { const m = /\/bh_en\/([^/]+)$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "clothes home" }; },
    pages: 4000,
    keep: 8000,
  },
  boutiqaat: {
    sitemaps: async () => ["https://www.boutiqaat.com/en-bh/men/products.xml", "https://www.boutiqaat.com/en-bh/women/products.xml"],
    // The last words are stock numbers: "ziaja-body-scrub-300ml-sc-00018125".
    row: (u) => { const m = /\/en-bh\/(?:wo)?men\/([^/]+)\/p\/$/.exec(u); return m && { t: titleFromSlug(m[1].replace(/(-[a-z]{1,4})?-\d{6,}.*$/, "")), c: "beauty" }; },
    pages: 6000,
    keep: 15000,
    priced: true,
  },
  sahara: {
    sitemaps: async () => ["https://www.saharamotorsbh.com/sitemap.xml"],
    row: (u) => { const m = /\/vehicles\/details\/([^/]+)$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "car" }; },
    used: true,
  },
  aldana: {
    links: async () => {
      const found = new Set<string>();
      for (const list of ["https://aldanacars.com/", "https://aldanacars.com/Cars/all_cars_grid"]) {
        for (const m of (await get(list)).body.matchAll(/https:\/\/aldanacars\.com\/Cars\/car_details\/\d+/g)) found.add(m[0]);
      }
      return [...found];
    },
    row: () => ({ t: "", c: "car" }),
    used: true,
  },
  gccauto: {
    sitemaps: () => nested("https://gccautotrader.com/sitemap_index.xml", /listings-sitemap/),
    row: (u) => { const m = /\/listings\/([^/]+)\/$/.exec(u); return m && { t: titleFromSlug(m[1]), c: "car" }; },
    used: true,
  },
};

/** The page lists that a shop names in robots.txt, or in the lists those point to. */
async function listed(origin: string, keep?: RegExp): Promise<string[]> {
  const { sitemaps } = await rulesFor(origin);
  const queue = sitemaps?.length ? [...sitemaps] : [`${origin}/sitemap.xml`];
  const seen = new Set<string>();
  const found: string[] = [];
  for (let map = queue.shift(); map && seen.size < 80; map = queue.shift()) {
    if (seen.has(map)) continue;
    seen.add(map);
    const body = await get(map).then((p) => p.body, () => "");
    const links = sitemapLinks(body);
    if (/<sitemapindex/i.test(body)) {
      const right = links.filter((u) => !keep || keep.test(u));
      queue.push(...(right.length ? right : links.slice(0, 60)));
    }
    else if (!keep || keep.test(map)) for (const u of links) found.push(u);
  }
  return found;
}

/** The last words of an address, when they read like a name. */
function slugTitle(url: string): string {
  const slug = new URL(url).pathname.replace(/\/$/, "").split("/").at(-1)!.replace(/\.html$/, "").replace(/-\d{4,}$/, "");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(slug) || !/[a-z]{3}/i.test(slug) ? "" : titleFromSlug(slug);
}

for (const [id, name, host, , product, lists] of OWN_SHOPS) {
  const suffix = new RegExp(`\\s*[|–-]\\s*(?:${name.replace(/[^\w\s]/g, ".")}).*$`, "i");
  PAGE_STORES[id] = {
    links: () => listed(`https://${host.split("/")[0]}`, lists),
    row: (u) => (product.test(u) ? { t: slugTitle(u) } : null),
    title: (t) => t.replace(suffix, ""),
    priced: true,
  };
}

async function pages(s: string, old: Row[]): Promise<Row[]> {
  const store = PAGE_STORES[s];
  // Deleted pages are left alone for three weeks, then tried once more.
  const dead = new Map(old.filter((r) => r.d && now() - (r.at ?? 0) < 21 * 1440).map((r) => [r.u, r]));
  old = old.filter((r) => !r.d);
  const known = new Map(old.map((r) => [r.u, r]));
  const rows: Row[] = [];
  const lists = store.links ? [await store.links()] : [];
  const days = new Map<number, number>();
  for (const map of (await store.sitemaps?.()) ?? []) {
    const { body } = await get(map);
    lists.push(sitemapLinks(body));
    for (const [ad, day] of store.days?.(body) ?? []) days.set(ad, day);
  }
  const posted = (u: string) => {
    const b = days.get(Number(/\/(\d+)\//.exec(u)?.[1]));
    return b === undefined ? {} : { b };
  };
  for (const list of lists) {
    for (const u of list) {
      const first = store.row(u);
      if (!first || dead.has(u)) continue;
      const seen = known.get(u);
      if (seen) rows.push(Object.assign(seen, first.c ? { c: first.c } : {}, posted(u)));
      else rows.push({ s, u, ...first, ...posted(u), p: null, ...(store.used ? { x: 1 as const } : {}) });
    }
  }
  // Now and then a store hands out only part of its list. Then the items we know stay.
  const listed = new Set(rows.map((r) => r.u));
  if (listed.size < old.length * 0.7) {
    console.log(`  ${s}: short list, ${listed.size} items, kept the ${old.length} known ones`);
    rows.push(...old.filter((r) => !listed.has(r.u)));
  }
  let unique = [...new Map(rows.map((r) => [r.u, r])).values()];
  if (store.keep && unique.length > store.keep) {
    const read = unique.filter((r) => r.at);
    const fresh = unique.filter((r) => !r.at);
    unique = [...fresh.slice(-Math.max(0, store.keep - read.length)), ...read];
  }
  if (!unique.length) throw new Error("empty product list");
  catalog.set(s, [...unique, ...dead.values()]);

  // Never-read pages first, then the ones read longest ago.
  // Stores list old pages first, so start from the end: newest ads and products matter most.
  const queue = [...unique].reverse().sort((a, b) => (a.at ?? 0) - (b.at ?? 0)).slice(0, Math.min(PAGES, store.pages ?? Infinity));
  const gone = new Set<string>();
  let failures = 0;
  let done = 0;
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      if (failures >= 12) return;
      try {
        const page = extractPage((await get(r.u)).body);
        failures = 0;
        if (page.rental) gone.add(r.u);
        else {
          if (page.title && store.title) page.title = store.title(page.title);
          apply(r, page, store.brand);
          if (store.priced && r.p === null) {
            gone.add(r.u);
            dead.set(r.u, { s, u: r.u, t: "", p: null, at: now(), d: 1 });
          }
        }
      } catch (e) {
        const status = e instanceof PageError ? e.status : 0;
        if (status === 404 || status === 410) {
          gone.add(r.u);
          dead.set(r.u, { s, u: r.u, t: "", p: null, at: now(), d: 1 });
        }
        else failures++;
      }
      if (++done % 500 === 0) {
        console.log(`  ${s}: ${done} pages`);
        save();
      }
    }
  };
  await Promise.all([worker(), worker()]);
  if (failures >= 12) console.log(`  ${s}: stopped early, the store kept refusing`);
  return [...unique.filter((r) => !gone.has(r.u) && r.t && (!store.priced || r.p !== null)), ...dead.values()];
}

function apply(r: Row, page: ReturnType<typeof extractPage>, brand?: string) {
  if (page.title) r.t = pageTitle(page.title);
  if (page.title && brand && !r.t.startsWith(brand)) r.t = `${brand} ${r.t}`;
  r.p = page.price && Math.round(page.price * 1000) / 1000;
  if (page.currency && page.currency !== "BHD") r.cur = page.currency;
  if (page.was) r.o = page.was;
  else delete r.o;
  if (page.image) r.i = page.image;
  if (page.used) r.x = 1;
  if (page.gtin) r.g = page.gtin;
  r.k = page.inStock ? 1 : 0;
  r.at = now();
}

/** Keeps the last ten prices of an item, so the site can show when a price changed. */
function remember(r: Row, was?: Pick<Row, "p" | "at" | "h">) {
  if (!was) return;
  const h = [...(was.h ?? [])];
  if (was.p !== null && was.at && r.p !== null && r.p !== was.p) h.push([Math.floor(was.at / 1440), was.p]);
  if (h.length) r.h = h.slice(-10);
}

// ---------- run ----------

const FEEDS: Record<string, () => Promise<Row[]>> = {
  kewalram: () => shopify("kewalram", "https://kewalrams.com"),
  decathlon: () => shopify("decathlon", "https://decathlon.bh"),
  asgharali: () => shopify("asgharali", "https://bh.asgharali.com"),
  ajmal: () => shopify("ajmal", "https://en-bh.ajmal.com", { brand: "Ajmal" }),
  shopkees: () => shopify("shopkees", "https://shopkees.com/en-bh"),
  ishop: () => woo("ishop", "https://ishopbahrain.com"),
  myg: () => woo("myg", "https://myginternational.com"),
  computia: () => woo("computia", "https://computia.me"),
  ...Object.fromEntries(SHOPS.map((x) => [x.id, () => shop(x)])),
};

/** How much to read from a shop: everything in Bahrain, less from shops further away, so the site stays quick. */
const DEPTH = { bahrain: { pages: 60, stocked: false }, gulf: { pages: 4, stocked: true }, world: { pages: 1, per: 100, stocked: true, options: 3 } };

async function shop({ id, home, feed, used }: (typeof SHOPS)[number]): Promise<Row[]> {
  const near = STORE.get(id)!.region;
  const rows = await (feed === "woo" ? woo(id, home) : shopify(id, home, DEPTH[near]));
  const odd = rows.find((r) => r.p !== null && toBhd(r.p, r.cur) === null);
  if (odd) throw new Error(`prices are in ${odd.cur}`);
  for (const r of rows) {
    if (used || /(used|pre-?owned|pre-?loved|refurbished)|مستعمل/i.test(r.c ?? "")) r.x = 1;
    if (id === "shams") r.c = "car";
  }
  return rows;
}

const catalog = new Map<string, Row[]>();
/** Currency rates for one euro, from the European Central Bank */
let euro: Rates = {};
for (const line of readLines(FILE)) {
  if (line.startsWith('{"rates"')) {
    euro = (JSON.parse(line) as { rates: Rates }).rates;
    continue;
  }
  const r = JSON.parse(line) as Row;
  const list = catalog.get(r.s);
  if (list) list.push(r);
  else catalog.set(r.s, [r]);
}

try {
  const { body } = await openAllowed("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml");
  const list = [...body.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)].map(([, c, r]) => [c, Number(r)] as const);
  if (list.length > 20) euro = Object.fromEntries(list);
  console.log(`rates: ${list.length} currencies`);
} catch (e) {
  console.log(`rates: kept the old ones. ${(e as Error).message}`);
}
setRates(euro);

let saved = 0;
/** Packing the file takes a while, so while stores are still being read it happens every five minutes at most. */
function save(final = false) {
  if (!final && Date.now() - saved < 300_000) return;
  saved = Date.now();
  const lines = [JSON.stringify({ rates: euro })];
  for (const rows of catalog.values()) for (const r of rows) if ((r.t || r.d) && !(PAGE_STORES[r.s]?.priced && r.p === null && !r.d)) lines.push(JSON.stringify(r));
  writeLines(FILE, lines);
}

const asked = process.argv.slice(2);
const wanted = (id: string) => !asked.length || asked.includes(id) || (asked.includes("shops") && SHOPS.some((x) => x.id === id)) || (asked.includes("new") && !catalog.has(id));

// One broken connection must not end a run that takes hours.
process.on("uncaughtException", (e) => console.log(`lost a connection: ${e.message}`));

async function readStore(id: string) {
  const old = catalog.get(id) ?? [];
  const before = new Map(old.map((r) => [r.u, { p: r.p, at: r.at, h: r.h }]));
  try {
    const rows = (FEEDS[id] ? await FEEDS[id]() : await pages(id, old)).flatMap((r) => tidy(r) ?? []);
    if (!rows.length) throw new Error("no items");
    for (const r of rows) {
      if (r.d) continue;
      if (isUsed(r.t)) r.x = 1;
      remember(r, before.get(r.u));
    }
    catalog.set(id, rows);
    save();
    console.log(`${id}: ${rows.filter((r) => !r.d).length} items, ${rows.filter((r) => r.p !== null).length} with a price`);
  } catch (e) {
    // Keep yesterday's items when a store is down.
    console.log(`${id}: FAILED, kept ${old.length} old items. ${(e as Error).message}`);
  }
}

// Slow stores all run side by side. The many small feeds take turns, thirty-two at a time, and the Shopify ones share one line.
const HOURS = { bahrain: 0, gulf: 30, world: 60 };
/** Bahrain shops are read every night. Gulf shops every second night and world shops every third, which is easier on everyone. */
const due = (id: string) => {
  const newest = (catalog.get(id) ?? []).reduce((n, r) => Math.max(n, r.at ?? 0), 0);
  return asked.includes(id) || now() - newest >= HOURS[STORE.get(id)!.region] * 60;
};
const feeds = Object.keys(FEEDS).filter((id) => wanted(id) && due(id));
await Promise.all([
  ...Object.keys(PAGE_STORES).filter(wanted).map(readStore),
  ...Array.from({ length: 32 }, async () => {
    for (let id = feeds.shift(); id; id = feeds.shift()) await readStore(id);
  }),
]);
save(true);
