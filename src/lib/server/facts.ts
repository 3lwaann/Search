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

/** Names most people know. A price cut on one of these says something. */
const KNOWN = /\b(apple|iphone|ipad|macbook|airpods|samsung|galaxy|sony|playstation|xbox|nintendo|bose|jbl|dyson|philips|lg|hp|dell|lenovo|asus|acer|canon|nikon|gopro|dji|garmin|fitbit|huawei|xiaomi|anker|logitech|razer|nike|adidas|puma|new balance|skechers|crocs|casio|seiko|citizen|fossil|swarovski|tefal|kenwood|delonghi|nespresso|braun|moulinex|kitchenaid|ninja|lego|barbie|samsonite|american tourister|ray-?ban|oakley|marshall|harman|nutribullet)\b/i;

/** Takes one item from each store in turn, so the first screen shows a bit of everything. */
function turns(list: Hit[]): Hit[] {
  const round = new Map<string, number>();
  return list
    .map((hit) => {
      const n = round.get(hit.store) ?? 0;
      round.set(hit.store, n + 1);
      return { hit, n };
    })
    .sort((a, b) => a.n - b.n)
    .map((x) => x.hit);
}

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
      // A cut over 70% is usually an old price typed wrong. Prices most people would pay are the ones worth showing.
      if (off >= 0.25 && off <= 0.7 && r.p >= 10 && r.p <= 400 && KNOWN.test(r.t)) cuts.push(toHit(r, i));
    }
  });

  // The biggest savings in dinars, two from each store at most.
  const seen = new Map<string, number>();
  const picked: Hit[] = [];
  for (const hit of cuts.sort((a, b) => b.was! - b.price! - (a.was! - a.price!))) {
    const n = seen.get(hit.store) ?? 0;
    if (n === 2) continue;
    seen.set(hit.store, n + 1);
    picked.push(hit);
    if (picked.length === 14) break;
  }

  const adNumber = (h: Hit) => Number(/car-details\/(\d+)/.exec(h.url)?.[1] ?? 0);
  return {
    products: rows.length,
    rates: rates(),
    perStore,
    cuts: picked,
    cars: cars.sort((a, b) => adNumber(b) - adNumber(a)).slice(0, 24),
    used: turns(used.sort((a, b) => b.price! - a.price!)).slice(0, 24),
    usedCount,
    brands: [...brands].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 24),
  };
}
