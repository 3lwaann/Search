// Numbers and picks for the front page, the used page and the store list. Worked out once, when the index is made.

import { rates, type Rates } from "../money";
import { STORE } from "../stores";
import type { Hit, Row } from "../types";
import { toHit } from "./hit";

export interface Facts {
  products: number;
  /** What other currencies cost, from the European Central Bank */
  rates: Rates;
  perStore: Record<string, { n: number; priced: number }>;
  cuts: Hit[];
  cars: Hit[];
  used: Hit[];
  usedCount: number;
  brands: { name: string; n: number }[];
}

const BRANDS = ["Toyota", "Nissan", "Lexus", "Honda", "Mercedes", "BMW", "Ford", "GMC", "Chevrolet", "Hyundai", "Kia", "Mitsubishi", "Mazda", "Audi", "Porsche", "Land Rover", "Range Rover", "Jeep", "Dodge", "Infiniti", "Volkswagen", "MG", "Suzuki", "Cadillac", "Mini", "Volvo", "Tesla", "Geely", "Jaguar", "Bentley", "Maserati", "Haval", "Changan"];

export function facts(rows: Row[]): Facts {
  const perStore: Facts["perStore"] = {};
  const cuts: Hit[] = [];
  const cars: Hit[] = [];
  const used: Hit[] = [];
  let usedCount = 0;
  const brands = new Map<string, number>();
  const brandWords = BRANDS.map((name) => ({ name, re: new RegExp(`\\b${name}\\b`, "i") }));
  rows.forEach((r, i) => {
    const s = (perStore[r.s] ??= { n: 0, priced: 0 });
    s.n++;
    if (r.p !== null) s.priced++;
    if (r.x === 1) {
      usedCount++;
      if (r.c === "car") for (const b of brandWords) if (b.re.test(r.t)) brands.set(b.name, (brands.get(b.name) ?? 0) + 1);
      if (r.p !== null && r.i && r.k !== 0) (r.c === "car" ? cars : used).push(toHit(r, i));
    } else if (r.o && r.p !== null && r.i && r.k !== 0 && r.at && STORE.get(r.s)?.region === "bahrain") {
      const off = 1 - r.p / r.o;
      // A cut over 75% is usually an old price typed wrong, and tiny items are not worth showing.
      if (off >= 0.35 && off <= 0.75 && r.p >= 8) cuts.push(toHit(r, i));
    }
  });

  // The biggest savings in dinars, with no store or near-identical name taking over.
  const seen = new Map<string, number>();
  const picked: Hit[] = [];
  for (const hit of cuts.sort((a, b) => b.was! - b.price! - (a.was! - a.price!))) {
    const name = hit.title.split(" ").slice(0, 2).join(" ");
    if ((seen.get(hit.store) ?? 0) >= 4 || seen.has(name)) continue;
    seen.set(hit.store, (seen.get(hit.store) ?? 0) + 1);
    seen.set(name, 1);
    picked.push(hit);
    if (picked.length === 8) break;
  }

  const adNumber = (h: Hit) => Number(/car-details\/(\d+)/.exec(h.url)?.[1] ?? 0);
  return {
    products: rows.length,
    rates: rates(),
    perStore,
    cuts: picked,
    cars: cars.sort((a, b) => adNumber(b) - adNumber(a)).slice(0, 24),
    used: used.sort((a, b) => b.price! - a.price!).slice(0, 24),
    usedCount,
    brands: [...brands].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 24),
  };
}
