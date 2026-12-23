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
  /** Today's lowest price */
  price: number | null;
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
}

let memo: { at: number; key: string; home: Home } | null = null;

export function home(): Home {
  const ix = getIndex();
  if (memo && memo.key === ix.version && Date.now() - memo.at < 10 * 60_000) return memo.home;
  const known = ix.facts as unknown as Facts;
  const models = showcase.models.map((m) => ({ ...m, price: search(ix, m.q, { region: "home" }).hits.find((h) => h.inStock)?.price ?? null }));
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
    home: { ...known, usedKinds, models, kinds: showcase.kinds, readStores: Object.keys(known.perStore).length, linkStores: STORES.filter((s) => s.access === "link").length },
  };
  return memo.home;
}
