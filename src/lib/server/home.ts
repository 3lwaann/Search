import "server-only";
import showcase from "../showcase.json";
import { STORES } from "../stores";
import { full, getIndex, search } from "./catalog";
import type { Facts } from "./facts";

export interface Model {
  name: string;
  /** The search it opens */
  q: string;
  src: string;
  /** Where the product is inside the photo: left, top, width and height, from 0 to 1 */
  box: number[];
  /** The colour of the light behind it */
  tint: string;
  /** Today's lowest price */
  price: number | null;
  /** The cheapest stores, one price each, the cheapest first */
  offers: { shop: string; price: number }[];
}

export interface Kind {
  en: string;
  ar: string;
  q: string;
  src: string;
  box: number[];
}

/** A kind of used thing, with the photo of one that is for sale now and the lowest price */
export interface UsedKind {
  en: string;
  ar: string;
  q: string;
  src: string;
  price: number;
}

const USED_KINDS: [string, string, string][] = [
  ["Cars", "سيارات", "car"],
  ["iPhone", "آيفون", "iphone"],
  ["Laptops", "لابتوبات", "laptop"],
  ["PlayStation", "بلايستيشن", "playstation"],
  ["Bags", "حقائب", "bag"],
  ["iPad", "آيباد", "ipad"],
  ["Samsung Galaxy", "سامسونج جالاكسي", "samsung galaxy"],
  ["Jackets", "جاكيتات", "jacket"],
];

export interface Home extends Facts {
  usedKinds: UsedKind[];
  readStores: number;
  linkStores: number;
  models: Model[];
  kinds: Kind[];
  /** All products with a price */
  priced: number;
  /** What the picture of the scanner shows */
  scan: Kind & { price: number | null };
}

let memo: { at: number; key: string; home: Home } | null = null;

type Hits = ReturnType<typeof search>["hits"];
/** One price from each store. A bundle for twice the money says nothing about the price of the thing. */
function offersOf(ix: ReturnType<typeof getIndex>, hits: Hits): Model["offers"] {
  const seen = new Set<string>();
  const one = hits.filter((h) => h.price !== null && h.price <= hits[0].price! * 1.6 && !seen.has(h.store) && seen.add(h.store));
  return one.slice(0, 4).map((h) => ({ shop: full(ix, h).shop, price: h.price! }));
}

/** When one store asks far less than all others, the price may be a mistake. It stays in the search, but the front page does not open with it. */
export const doubtful = (prices: number[]) => prices.length > 2 && prices[0] < prices[1] * 0.6;

/** Phones are numbered by year. When several Bahrain stores sell the next one, the front page shows that one, with a store's own photo. */
export function newest(ix: ReturnType<typeof getIndex>, m: (typeof showcase.models)[number]): Model {
  const [, before, number] = /(iPhone |Galaxy S)(\d+)/.exec(m.name) ?? [];
  const now = search(ix, m.q, { region: "home" }).hits.filter((h) => h.inStock);
  const same: Model = { ...m, price: now[0]?.price ?? null, offers: offersOf(ix, now) };
  if (!number) return same;
  const next = (s: string) => s.replace(before + number, before + (Number(number) + 1));
  const hits = search(ix, next(m.q), { region: "home" }).hits.filter((h) => h.inStock);
  if (new Set(hits.map((h) => h.store)).size < 3) return same;
  const src = hits.map((h) => full(ix, h).image).find((x) => x && /cdn\.(shopify|ourshopee)\.com/.test(x));
  return src ? { name: next(m.name), q: next(m.q), src, box: [0.1, 0.05, 0.8, 0.9], tint: m.tint, price: hits[0].price, offers: offersOf(ix, hits) } : same;
}

export function home(): Home {
  const ix = getIndex();
  if (memo && memo.key === ix.version && Date.now() - memo.at < 10 * 60_000) return memo.home;
  const known = ix.facts as unknown as Facts;
  const all = showcase.models.map((m) => newest(ix, m)).filter((m) => m.price !== null);
  const sure = all.filter((m) => {
    const stores = new Map<string, number>();
    for (const h of search(ix, m.q, { region: "home" }).hits) if (h.inStock && h.price !== null && !stores.has(h.store)) stores.set(h.store, h.price);
    return !doubtful([...stores.values()]);
  });
  const models = sure.length ? sure : showcase.models.map((m) => newest(ix, m));
  const chair = showcase.kinds.find((k) => k.en === "Chairs") ?? showcase.kinds[0];
  const usedKinds = USED_KINDS.flatMap(([en, ar, q]): UsedKind[] => {
    const hits = search(ix, q, { condition: "used", region: "home" }).hits.filter((h) => h.inStock);
    if (hits.length < 4) return [];
    if (q === "car" && known.cars[0]?.image) return [{ en, ar, q, price: hits[0].price!, src: known.cars[0].image }];
    const pictures = hits.slice(0, 40).map((h) => full(ix, h).image).filter((x) => x !== null);
    // Shopify photos blend into the tile best.
    const src = pictures.find((x) => x.startsWith("https://cdn.shopify.com/")) ?? pictures[0];
    return src ? [{ en, ar, q, price: hits[0].price!, src }] : [];
  });
  memo = {
    at: Date.now(),
    key: ix.version,
    home: { ...known, usedKinds, models, kinds: showcase.kinds, priced: Object.values(known.perStore).reduce((n, s) => n + s.priced, 0), scan: { ...chair, price: search(ix, chair.q, { region: "home" }).hits.find((h) => h.inStock)?.price ?? null }, readStores: Object.keys(known.perStore).length, linkStores: STORES.filter((s) => s.access === "link").length },
  };
  return memo.home;
}
