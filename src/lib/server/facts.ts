// Numbers and picks for the front page, the used page and the store list. Worked out once, when the index is made.

import { rates, type Rates } from "../money";
import { postedDay } from "../posted";
import { STORE } from "../stores";
import { words } from "../text";
import type { Hit, Row } from "../types";
import { toHit } from "./hit";
import { phrases, type Phrase } from "./phrases";

export interface Facts {
  products: number;
  /** What other currencies cost, from the European Central Bank */
  rates: Rates;
  perStore: Record<string, { n: number; priced: number }>;
  /** What each store's page opens with, as places in the catalogue */
  front: Record<string, number[]>;
  cuts: Hit[];
  cars: Hit[];
  used: Hit[];
  usedCount: number;
  brands: { name: string; n: number }[];
  /** What the search box offers while someone types */
  phrases: Phrase[];
}

const BRANDS = ["Toyota", "Nissan", "Lexus", "Honda", "Mercedes", "BMW", "Ford", "GMC", "Chevrolet", "Hyundai", "Kia", "Mitsubishi", "Mazda", "Audi", "Porsche", "Land Rover", "Range Rover", "Jeep", "Dodge", "Infiniti", "Volkswagen", "MG", "Suzuki", "Cadillac", "Mini", "Volvo", "Tesla", "Geely", "Jaguar", "Bentley", "Maserati", "Haval", "Changan"];

/** Names most people know. A price cut on one of these says something. */
const KNOWN = /\b(apple|iphone|ipad|macbook|airpods|samsung|galaxy|sony|playstation|xbox|nintendo|bose|jbl|dyson|philips|lg|hp|dell|lenovo|asus|acer|canon|nikon|gopro|dji|garmin|fitbit|huawei|xiaomi|anker|logitech|razer|nike|adidas|puma|new balance|skechers|crocs|casio|seiko|citizen|fossil|swarovski|tefal|kenwood|delonghi|nespresso|braun|moulinex|kitchenaid|ninja|lego|barbie|samsonite|american tourister|ray-?ban|oakley|marshall|harman|nutribullet)\b/i;

/** Parts and extras of known things. A charger for a ThinkPad is not a deal on a ThinkPad. */
const EXTRA = /\b(?:adapt[eo]rs?|chargers?|cables?|cases?|covers?|batter(?:y|ies)|straps?|protectors?|replacement|spare|compatible|genuine|refill|toner|ink)\b/i;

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

/** One product from each part of a store, the biggest parts first, so its page does not open on forty batteries. */
function shopWindow(rows: Row[], from: number, to: number): number[] {
  const parts = new Map<string, number[]>();
  const shop = STORE.get(rows[from].s)?.name.toLowerCase();
  for (let i = from; i < to; i++) {
    const r = rows[i];
    if (r.p === null || !r.i || r.k === 0 || !/\s/.test(r.t)) continue;
    // Shops with one category for everything are split by brand, which most names start with. IKEA puts its own name first.
    const part = `${r.c ?? ""} ${KNOWN.exec(r.t)?.[0].toLowerCase() ?? r.t.toLowerCase().split(" ").find((w) => w !== shop)}`;
    const list = parts.get(part);
    if (list) list.push(i);
    else parts.set(part, [i]);
  }
  const known = (list: number[]) => (KNOWN.test(rows[list[0]].t) ? 3 : 1);
  return [...parts.values()]
    .sort((a, b) => b.length * known(b) - a.length * known(a))
    .slice(0, STORE.get(rows[from].s)?.region === "bahrain" ? 24 : 12)
    // Near the top of the range. The very top is often a set of fifty or a typing mistake.
    .map((list) => list.sort((a, b) => rows[b].p! - rows[a].p!)[Math.floor(list.length / 6)]);
}

export function facts(rows: Row[]): Facts {
  const perStore: Facts["perStore"] = {};
  const cuts: Hit[] = [];
  const cars: { hit: Hit; day: number }[] = [];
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
      if (r.p !== null && r.i && r.k !== 0) {
        if (r.c === "car") {
          const day = postedDay(r);
          if (day !== null) cars.push({ hit: toHit(r, i), day });
        }
        // Things to pick up here, from names people know.
        else if (STORE.get(r.s)?.region === "bahrain" && r.p >= 15 && r.p <= 1500 && KNOWN.test(r.t) && !EXTRA.test(r.t) && !/\bjail/i.test(r.t)) used.push(toHit(r, i));
      }
    } else if (r.o && r.p !== null && r.i && r.k !== 0 && r.at && STORE.get(r.s)?.region === "bahrain") {
      const off = 1 - r.p / r.o;
      // A cut over 70% is usually an old price typed wrong. Prices most people would pay are the ones worth showing.
      if (off >= 0.25 && off <= 0.7 && r.p >= 10 && r.p <= 400 && KNOWN.test(r.t) && !EXTRA.test(r.t)) cuts.push(toHit(r, i));
    }
  });

  // The biggest savings in dinars, two from each store at most.
  const seen = new Map<string, number>();
  const models = new Set<string>();
  const picked: Hit[] = [];
  for (const hit of cuts.sort((a, b) => b.was! - b.price! - (a.was! - a.price!))) {
    const n = seen.get(hit.store) ?? 0;
    // The same phone in three sizes is one deal.
    const model = words(hit.title).slice(0, 4).join(" ");
    if (n === 2 || models.has(model)) continue;
    models.add(model);
    seen.set(hit.store, n + 1);
    picked.push(hit);
    if (picked.length === 14) break;
  }

  const front: Facts["front"] = {};
  for (let from = 0, to = 0; from < rows.length; from = to) {
    while (to < rows.length && rows[to].s === rows[from].s) to++;
    front[rows[from].s] = shopWindow(rows, from, to);
  }

  return {
    products: rows.length,
    rates: rates(),
    perStore,
    front,
    cuts: picked,
    // The newest ads, one from each dealer in turn.
    cars: turns(cars.sort((a, b) => b.day - a.day).slice(0, 120).map((x) => x.hit)).slice(0, 24),
    used: turns(used.sort((a, b) => b.price! - a.price!)).slice(0, 24),
    usedCount,
    brands: [...brands].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    phrases: phrases(rows),
  };
}
