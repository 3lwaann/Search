import "server-only";
import { STORES } from "../stores";
import type { Hit } from "../types";
import { getIndex, search, toHit } from "./catalog";

const POPULAR = ["iPhone 17 Pro Max 256GB", "PlayStation 5", "Samsung Galaxy S25 Ultra", "AirPods Pro", "MacBook Air", "Air fryer", "Dyson vacuum", "RTX 5070", "Smart TV 55 inch", "Lattafa Khamrah", "Casio watch", "Treadmill"];

export interface Home {
  products: number;
  readStores: number;
  linkStores: number;
  popular: { q: string; hit: Hit }[];
  cuts: Hit[];
  cars: Hit[];
  used: Hit[];
  usedCount: number;
  brands: { name: string; n: number }[];
  perStore: Record<string, { n: number; priced: number }>;
}

const BRANDS = ["Toyota", "Nissan", "Lexus", "Honda", "Mercedes", "BMW", "Ford", "GMC", "Chevrolet", "Hyundai", "Kia", "Mitsubishi", "Mazda", "Audi", "Porsche", "Land Rover", "Range Rover", "Jeep", "Dodge", "Infiniti", "Volkswagen", "MG", "Suzuki", "Cadillac", "Mini", "Volvo", "Tesla", "Geely", "Jaguar", "Bentley", "Maserati", "Haval", "Changan"];

let memo: { at: number; key: number; home: Home } | null = null;

export function home(): Home {
  const ix = getIndex();
  if (memo && memo.key === ix.builtAt && Date.now() - memo.at < 10 * 60_000) return memo.home;

  const perStore: Home["perStore"] = {};
  const cuts: { hit: Hit; off: number }[] = [];
  const cars: Hit[] = [];
  const used: Hit[] = [];
  let usedCount = 0;
  const brands = new Map<string, number>();
  const brandWords = BRANDS.map((name) => ({ name, re: new RegExp(`\\b${name}\\b`, "i") }));
  ix.rows.forEach((r, i) => {
    const s = (perStore[r.s] ??= { n: 0, priced: 0 });
    s.n++;
    if (r.p !== null) s.priced++;
    if (r.x === 1) {
      usedCount++;
      if (r.c === "car") for (const b of brandWords) if (b.re.test(r.t)) brands.set(b.name, (brands.get(b.name) ?? 0) + 1);
      if (r.p !== null && r.i && r.k !== 0) (r.c === "car" ? cars : used).push(toHit(r, i));
    } else if (r.o && r.p !== null && r.i && r.k !== 0) {
      const off = 1 - r.p / r.o;
      // A cut over 75% is usually an old price typed wrong, and tiny items are not worth showing.
      if (off >= 0.35 && off <= 0.75 && r.p >= 8) cuts.push({ hit: toHit(r, i), off });
    }
  });

  const popular = POPULAR.flatMap((q) => {
    const best = search(ix, q).hits.find((h) => h.inStock && h.image);
    return best ? [{ q, hit: best }] : [];
  });

  // The biggest savings in dinars, with no store or near-identical name taking over.
  const seen = new Map<string, number>();
  const picked: Hit[] = [];
  for (const { hit } of cuts.sort((a, b) => b.hit.was! - b.hit.price! - (a.hit.was! - a.hit.price!))) {
    const name = hit.title.split(" ").slice(0, 2).join(" ");
    if ((seen.get(hit.store) ?? 0) >= 4 || seen.has(name)) continue;
    seen.set(hit.store, (seen.get(hit.store) ?? 0) + 1);
    seen.set(name, 1);
    picked.push(hit);
    if (picked.length === 8) break;
  }

  const adNumber = (h: Hit) => Number(/car-details\/(\d+)/.exec(h.url)?.[1] ?? 0);
  const homeData: Home = {
    products: ix.rows.length,
    readStores: Object.keys(perStore).length,
    linkStores: STORES.filter((s) => s.access === "link").length,
    popular,
    cuts: picked,
    cars: cars.sort((a, b) => adNumber(b) - adNumber(a)).slice(0, 24),
    used: used.sort((a, b) => b.price! - a.price!).slice(0, 24),
    usedCount,
    brands: [...brands].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 24),
    perStore,
  };
  memo = { at: Date.now(), key: ix.builtAt, home: homeData };
  return homeData;
}
