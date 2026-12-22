import "server-only";
import { STORES } from "../stores";
import type { Hit } from "../types";
import { full, getIndex, search } from "./catalog";
import type { Facts } from "./facts";
import { payload, readFilters, type Pearl } from "./query";

const POPULAR = ["iPhone 17 Pro Max 256GB", "PlayStation 5", "Samsung Galaxy S25 Ultra", "AirPods Pro", "MacBook Air", "Air fryer", "Dyson vacuum", "RTX 5070", "Smart TV 55 inch", "Lattafa Khamrah", "Casio watch", "Treadmill"];

const STRINGS = ["iPhone 17 Pro Max", "PlayStation 5", "AirPods Pro", ...POPULAR];

export interface Home extends Facts {
  readStores: number;
  linkStores: number;
  popular: { q: string; hit: Hit }[];
  /** All prices of one popular item, for the string of pearls on the front page */
  string: { q: string; n: number; pearls: Pearl[] } | null;
}

let memo: { at: number; key: string; home: Home } | null = null;

export function home(): Home {
  const ix = getIndex();
  if (memo && memo.key === ix.version && Date.now() - memo.at < 10 * 60_000) return memo.home;
  const known = ix.facts as unknown as Facts;
  const popular = POPULAR.flatMap((q) => {
    for (const h of search(ix, q).hits.slice(0, 40)) {
      const hit = h.inStock ? full(ix, h) : null;
      if (hit?.image) return [{ q, hit }];
    }
    return [];
  });
  // A good string has a pearl for every price, and enough of them. Longer lists are thinned out, so those are left out.
  let string: Home["string"] = null;
  for (const q of STRINGS) {
    const { strand, total } = payload(q, readFilters({}));
    if (total > 90 || new Set(strand.map((p) => p.price)).size < 12) continue;
    string = { q, n: strand.length, pearls: strand };
    break;
  }
  memo = {
    at: Date.now(),
    key: ix.version,
    home: { ...known, popular, string, readStores: Object.keys(known.perStore).length, linkStores: STORES.filter((s) => s.access === "link").length },
  };
  return memo.home;
}
