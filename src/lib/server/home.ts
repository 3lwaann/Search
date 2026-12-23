import "server-only";
import showcase from "../showcase.json";
import { STORES } from "../stores";
import { getIndex, search } from "./catalog";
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

export interface Home extends Facts {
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
  const models = showcase.models.map((m) => ({ ...m, price: search(ix, m.q).hits.find((h) => h.inStock)?.price ?? null }));
  memo = {
    at: Date.now(),
    key: ix.version,
    home: { ...known, models, kinds: showcase.kinds, readStores: Object.keys(known.perStore).length, linkStores: STORES.filter((s) => s.access === "link").length },
  };
  return memo.home;
}
