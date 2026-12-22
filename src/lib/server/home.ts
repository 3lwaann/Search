import "server-only";
import { STORES } from "../stores";
import type { Hit } from "../types";
import { full, getIndex, search } from "./catalog";
import type { Facts } from "./facts";

const POPULAR = ["iPhone 17 Pro Max 256GB", "PlayStation 5", "Samsung Galaxy S25 Ultra", "AirPods Pro", "MacBook Air", "Air fryer", "Dyson vacuum", "RTX 5070", "Smart TV 55 inch", "Lattafa Khamrah", "Casio watch", "Treadmill"];

export interface Home extends Facts {
  readStores: number;
  linkStores: number;
  popular: { q: string; hit: Hit }[];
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
  memo = {
    at: Date.now(),
    key: ix.version,
    home: { ...known, popular, readStores: Object.keys(known.perStore).length, linkStores: STORES.filter((s) => s.access === "link").length },
  };
  return memo.home;
}
