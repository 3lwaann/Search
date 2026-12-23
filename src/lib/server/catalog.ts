// Loads the catalogue once per server process and answers searches from memory.

import { join } from "node:path";
import { GOODS } from "../goods";
import { isScaleModel, leastPrice, partPrice, SIDE_SHOPS, SIDE_SHOPS_FOR_THINGS } from "../kinds";
import { STORE } from "../stores";
import { oneTypo, queryWords } from "../text";
import { setRates, type Rates } from "../money";
import { facts } from "./facts";
import { readLines } from "./file";
import { toHit } from "./hit";
import { byStore, inMemory, isPacked, openPacked, type Index } from "./shelf";
import { changesModel, isUsed, judge, onlyLooksUsed, sameProductKey, SYNONYMS, tooLow, tooLowForCar, usualPrice } from "../match";
import type { Hit, Region, Row, Tier } from "../types";

export { toHit } from "./hit";
export type { Index } from "./shelf";

export function buildIndex(list: Row[]): Index {
  const rows = byStore(list);
  return inMemory(rows, "memory", { ...facts(rows) });
}

export function parseCatalog(lines: Iterable<string>): Row[] {
  const rows: Row[] = [];
  for (const line of lines) {
    if (line.startsWith('{"rates"')) {
      setRates((JSON.parse(line) as { rates: Rates }).rates);
      continue;
    }
    const r = JSON.parse(line) as Row;
    if (r.d || !STORE.has(r.s)) continue;
    if (isUsed(r.t)) r.x = 1;
    else if (r.x && onlyLooksUsed(r.t)) delete r.x;
    r.p = plausible(r);
    rows.push(r);
  }
  return rows;
}

let current: Index | null = null;

/** The index made by scripts/pack.ts before a build. Without one, it is built from the catalogue file, which takes a few seconds. */
export function getIndex(): Index {
  if (!current) {
    const data = join(process.cwd(), "data");
    current = isPacked(join(data, "index")) ? openPacked(join(data, "index")) : buildIndex(parseCatalog(readLines(join(data, "catalog.jsonl.gz"))));
    setRates(current.facts.rates as Rates | undefined);
  }
  return current;
}

// ---------- searching ----------

function prefixed(ix: Index, w: string): string[] {
  let lo = 0;
  let hi = ix.vocab.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ix.vocab[mid] < w) lo = mid + 1;
    else hi = mid;
  }
  const out: string[] = [];
  for (let i = lo; i < ix.vocab.length && ix.vocab[i].startsWith(w) && out.length < 200; i++) out.push(ix.vocab[i]);
  return out;
}

const singular = (w: string) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : null);

/** Every catalogue word that can stand for the searched word. */
function expand(ix: Index, w: string, loose: boolean): { words: string[]; fixed?: string } {
  const out = new Set<string>();
  if (ix.count(w)) out.add(w);
  const one = singular(w);
  if (one && ix.count(one)) out.add(one);
  if (ix.count(`${w}s`) && !/\d/.test(w)) out.add(`${w}s`);
  for (const other of SYNONYMS[w] ?? []) if (ix.count(other)) out.add(other);
  // Unfinished words, while typing: "samsu" finds samsung. Numbers must be exact.
  if (loose && !/\d/.test(w) && w.length >= 2) for (const p of prefixed(ix, w)) out.add(p);
  if (!out.size && !/\d/.test(w) && w.length >= 3) for (const p of prefixed(ix, w)) out.add(p);
  if (out.size) return { words: [...out] };
  if (w.length >= 4 && !/^\d/.test(w)) {
    let best: string | undefined;
    let count = 0;
    for (const v of ix.vocab) {
      if (Math.abs(v.length - w.length) > 1 || !oneTypo(w, v)) continue;
      const n = ix.count(v);
      // People rarely miss the first letter, so "ophone" may become the very common "iphone", but "drone" must not become "prone".
      if (v[0] !== w[0] && n < ix.size / 500) continue;
      if (n > count) [best, count] = [v, n];
    }
    if (best) return { words: [best], fixed: best };
  }
  return { words: [] };
}

type Ids = ArrayLike<number>;

function union(ix: Index, list: string[]): Ids {
  if (list.length === 1) return ix.post(list[0]);
  const all = list.map((w) => ix.post(w));
  const out = new Uint32Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  out.sort();
  let n = 0;
  for (let i = 0; i < out.length; i++) if (i === 0 || out[i] !== out[i - 1]) out[n++] = out[i];
  return out.subarray(0, n);
}

function intersect(a: Ids, b: Ids): number[] {
  const out: number[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      out.push(a[i]);
      i++;
      j++;
    } else if (a[i] < b[j]) i++;
    else j++;
  }
  return out;
}

export type Condition = "new" | "used" | "all";

export interface SearchOptions {
  condition?: Condition;
  /** One place, or "home": stores in Bahrain when enough of them have it, else everywhere. Left out means everywhere. */
  region?: Region | "home";
  stores?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: "price" | "price-desc" | "relevance";
}

/** One found product, with only what is needed to sort and filter. `full` adds the title, the picture and the rest. */
export interface Found {
  i: number;
  store: string;
  /** In dinars */
  price: number | null;
  inStock: boolean;
  tier: Tier;
  reason?: Hit["reason"];
  more?: number;
}

export interface SearchResult {
  /** What was searched for after fixing typing mistakes, when that changed anything */
  corrected: string | null;
  /** Words nothing matched, left out so the rest could still be found */
  ignored: string[];
  hits: Found[];
  related: Found[];
  /** Matches whose price has not been read yet */
  unpriced: Found[];
  /** Number of matches in each store */
  stores: { id: string; count: number }[];
  /** The place these are from. "home" turns into Bahrain or everywhere. */
  region: Region | "all";
  /** Number of matches in each place */
  places: Record<Region, number>;
}

export function full(ix: Index, f: Found): Hit {
  return { ...toHit(ix.row(f.i), f.i), tier: f.tier, ...(f.reason ? { reason: f.reason } : {}), ...(f.more ? { more: f.more } : {}) };
}

/** Everything with a price in one store, in the store's own order. Items that can be bought now come first. */
export function ofStore(ix: Index, id: string): Found[] {
  const first = (ix.facts.front as Record<string, number[]> | undefined)?.[id] ?? [];
  const lead = new Set(first);
  const now: Found[] = [];
  const out: Found[] = [];
  for (let [i, end] = ix.range(id); i < end; i++) {
    const price = ix.price(i);
    if (price !== null && !lead.has(i)) (ix.inStock(i) ? now : out).push({ i, store: id, price, inStock: ix.inStock(i), tier: "match" });
  }
  const top = first.flatMap((i): Found[] => {
    const price = ix.price(i);
    return price === null ? [] : [{ i, store: id, price, inStock: ix.inStock(i), tier: "match" }];
  });
  return collapse(ix, [...top, ...now, ...out]);
}

/** For these the other word says more than the searched one: a MacBook is a laptop, but not every laptop is one. */
const KEEP_WORDS = new Set("laptop phone mobile smartphone screen earbuds perfume drone conditioner sandals".split(" "));

/** Very wide searches look closely at this many products, the cheapest first. */
const CLOSE_LOOK = 60_000;
/** So many prices in Bahrain are enough to show those first. */
const ENOUGH = 4;
const near = (store: string): Region => STORE.get(store)!.region;

export function search(ix: Index, q: string, o: SearchOptions = {}): SearchResult {
  const asked = queryWords(q);
  const all = searchWords(ix, asked, o);
  if (all.hits.length || all.unpriced.length || asked.length < 4 || asked.length > 8) return all;
  // Too many words for any one title. Leave out the one word that brings back the most, but never a model number or a "Pro".
  let best = all;
  let left = "";
  for (const w of asked) {
    if (/\d/.test(w) || changesModel(w, [])) continue;
    const r = searchWords(ix, asked.filter((x) => x !== w), o);
    if (r.hits.length > best.hits.length) [best, left] = [r, w];
  }
  return left ? { ...best, ignored: [...best.ignored, left] } : all;
}

function searchWords(ix: Index, asked: string[], o: SearchOptions): SearchResult {
  const empty: SearchResult = { corrected: null, ignored: [], hits: [], related: [], unpriced: [], stores: [], region: "all", places: { bahrain: 0, gulf: 0, world: 0 } };
  if (!asked.length) return empty;

  const used = asked.includes("used");
  const terms = asked.filter((w) => w !== "used");
  if (!terms.length) return empty;

  const ignored: string[] = [];
  const finalWords: string[] = [];
  const sets: { word: string; ids: Ids; any: Set<string> }[] = [];
  terms.forEach((w, n) => {
    const { words, fixed } = expand(ix, w, n === terms.length - 1 && terms.length > 1 && !ix.count(w));
    if (!words.length) return ignored.push(w);
    finalWords.push(fixed ?? w);
    sets.push({ word: fixed ?? w, ids: union(ix, words), any: new Set(words) });
  });
  if (!sets.length) return { ...empty, ignored };

  sets.sort((a, b) => a.ids.length - b.ids.length);
  let ids = sets[0].ids;
  for (const s of sets.slice(1)) {
    const next = intersect(ids, s.ids);
    // A word that empties the list is dropped, and the page says so.
    if (next.length) ids = next;
    else ignored.push(s.word);
  }

  const condition = o.condition ?? (used ? "used" : "new");
  const live = sets.filter((x) => !ignored.includes(x.word));
  // "Baby car seat" is often sold as just "car seat" in the baby department, and car ads never say "car".
  const fromShelf = (word: string, i: number) => (/^(baby|kids|home)$/.test(word) && live.length >= 3) || (/^cars?$/.test(word) && ix.car(i));
  const inTitle = (i: number, title: string[]) => live.every((x) => title.some((w) => x.any.has(w)) || fromShelf(x.word, i));
  const allowed: number[] = [];
  for (let k = 0; k < ids.length; k++) {
    const i = ids[k];
    if (condition !== "all" && ix.used(i) !== (condition === "used")) continue;
    allowed.push(i);
  }
  if (allowed.length > CLOSE_LOOK) {
    // Stores in Bahrain first, then the cheapest.
    const cost = (i: number) => (ix.price(i) ?? 1e9) + (ix.inStock(i) ? 0 : 1e6) + (near(ix.store(i)) === "bahrain" ? 0 : 1e10);
    allowed.sort((a, b) => cost(a) - cost(b));
    allowed.length = CLOSE_LOOK;
  }
  // Shops file odd things under a department, so an item found only that way waits behind real title matches.
  let real = 0;
  for (const i of allowed) if (inTitle(i, ix.words(i)) && ++real >= 5) break;
  const strict = real >= 5;
  const kept = finalWords.filter((w) => !ignored.includes(w));
  const hits: Found[] = [];
  const related: Found[] = [];
  const unpriced: Found[] = [];
  const scores = new Map<number, number>();
  const counts = new Map<string, number>();
  const thing = leastPrice(kept) > 0;
  const toys = live.length === 1 && /^cars?$/.test(live[0].word);

  // A shop may write "bicycle" for "bike". The checks on a name then read it the way it was searched.
  const same = new Map<string, string>();
  for (const x of live) if (ix.count(x.word) && !KEEP_WORDS.has(x.word) && !/\d/.test(x.word)) for (const w of x.any) if (w !== x.word) same.set(w, x.word);

  for (const i of allowed) {
    const own = ix.words(i);
    const title = same.size ? own.map((w) => same.get(w) ?? w) : own;
    const verdict = (toys && !ix.car(i)) || (strict && !inTitle(i, title)) || (thing && isScaleModel(title)) ? { tier: "related" as const, reason: "department" as const } : judge(kept, title);
    const hit: Found = { i, store: ix.store(i), price: ix.price(i), inStock: ix.inStock(i), ...verdict };
    if (hit.tier === "match") counts.set(hit.store, (counts.get(hit.store) ?? 0) + 1);
    scores.set(i, score(kept, title));
    if (hit.price === null) {
      // Used ads often say "call for price", so those stay visible even after the page was read.
      if (hit.tier === "match" && (ix.used(i) || ix.row(i).at === undefined)) unpriced.push(hit);
    } else (hit.tier === "match" ? hits : related).push(hit);
  }

  // "Mercedes" between used things is the car, not the racing jacket.
  if (condition === "used") {
    const cars = hits.filter((h) => ix.car(h.i));
    if (cars.length >= 10 && cars.length < hits.length && cars.length / hits.length > 0.6) {
      for (const h of hits) if (!ix.car(h.i)) related.push({ ...h, tier: "related", reason: "department" });
      hits.splice(0, hits.length, ...cars);
    }
  }

  // A few answers from a shop of another kind are about something else with the same name.
  const side = new Set((thing ? SIDE_SHOPS_FOR_THINGS : SIDE_SHOPS).map((g): string => GOODS[g][0]));
  const from = new Map<string, number>();
  for (const h of hits) from.set(STORE.get(h.store)!.sells, (from.get(STORE.get(h.store)!.sells) ?? 0) + 1);
  for (const sells of from.keys()) if (!side.has(sells) || hits.length < 12 || from.get(sells)! / hits.length > (thing ? 0.3 : 0.2)) side.delete(sells);
  if (hits.length >= 12 && [...from.keys()].some((x) => side.has(x))) {
    const stay = hits.filter((h) => !side.has(STORE.get(h.store)!.sells) || ix.used(h.i));
    for (const h of hits) if (side.has(STORE.get(h.store)!.sells) && !ix.used(h.i)) related.push({ ...h, tier: "related", reason: "department" });
    hits.splice(0, hits.length, ...stay);
  }

  // What a thing costs in Bahrain says best which prices are too low to be true. Ten thousand case shops abroad do not.
  const stocked = hits.filter((h) => h.inStock);
  const local = stocked.filter((h) => near(h.store) === "bahrain");
  const prices = (local.length >= ENOUGH ? local : stocked).map((h) => h.price!);
  const floor = tooLow(kept, prices, condition === "used");
  const least = thing ? partPrice(kept, prices, condition === "used") : 0;
  // The filters come after the price check, so narrowing a search can never let a suspicious price back in.
  const wanted = (h: Found) =>
    (!o.stores?.length || o.stores.includes(h.store)) &&
    (!o.inStock || h.inStock) &&
    (h.price === null || ((o.min === undefined || h.price >= o.min) && (o.max === undefined || h.price <= o.max)));
  const usual = usualPrice(hits.filter((h) => ix.car(h.i)).map((h) => h.price!));
  const suspect = (h: Found) => h.price! < floor || (ix.car(h.i) && tooLowForCar(ix.words(h.i), h.price!, usual));
  const part = (h: Found) => h.price! < least && !ix.car(h.i);
  const good = hits.filter((h) => !suspect(h) && !part(h) && wanted(h));
  const places: SearchResult["places"] = { bahrain: 0, gulf: 0, world: 0 };
  for (const h of good) places[near(h.store)]++;
  const region = o.region !== "home" ? (o.region ?? "all") : good.filter((h) => h.inStock && near(h.store) === "bahrain").length >= ENOUGH ? "bahrain" : "all";
  const here = (h: { store: string }) => region === "all" || near(h.store) === region;
  const main = good.filter(here);
  const close = [...related, ...hits.filter((h) => suspect(h) || part(h)).map((h) => ({ ...h, tier: "related" as const, reason: suspect(h) ? ("low-price" as const) : ("part" as const) }))].filter((h) => wanted(h) && here(h));

  const byScore = (a: Found, b: Found) => scores.get(b.i)! - scores.get(a.i)!;
  const byPrice = (a: Found, b: Found) => Number(b.inStock) - Number(a.inStock) || a.price! - b.price! || byScore(a, b);
  const order =
    o.sort === "relevance"
      ? (a: Found, b: Found) => byScore(a, b) || byPrice(a, b)
      : o.sort === "price-desc"
        ? (a: Found, b: Found) => Number(b.inStock) - Number(a.inStock) || b.price! - a.price!
        : byPrice;

  const corrected = finalWords.join(" ");
  return {
    corrected: finalWords.length + ignored.filter((w) => !finalWords.includes(w)).length === terms.length && terms.some((w) => !finalWords.includes(w) && !ignored.includes(w)) ? corrected : null,
    ignored,
    hits: collapse(ix, main.sort(order)),
    related: collapse(ix, close.sort(byPrice)),
    unpriced: unpriced.filter((h) => wanted(h) && here(h)).sort(byScore),
    region,
    places,
    stores: [...counts].map(([id, count]) => ({ id, store: id, count })).filter(here).map(({ id, count }) => ({ id, count })).sort((a, b) => b.count - a.count),
  };
}

function collapse(ix: Index, hits: Found[]): Found[] {
  const first = new Map<string, Found>();
  const out: Found[] = [];
  for (const h of hits) {
    // Two used items are never the same item.
    const key = ix.used(h.i) ? String(h.i) : `${h.store} ${h.price} ${h.inStock} ${sameProductKey(ix.words(h.i))}`;
    const seen = first.get(key);
    if (seen) seen.more = (seen.more ?? 0) + 1;
    else {
      first.set(key, h);
      out.push(h);
    }
  }
  return out;
}

/** Higher when the searched words come early and fill more of the title. */
function score(query: string[], title: string[]): number {
  let first = title.length;
  let found = 0;
  for (const w of query) {
    const at = title.indexOf(w);
    if (at === -1) continue;
    found++;
    first = Math.min(first, at);
  }
  return found * 4 - first * 0.6 - title.length * 0.08;
}

const ARABIC = /[\u0600-\u06ff]/;

/** Search words people are likely to be typing, taken from real product titles. */
export function suggest(ix: Index, q: string, limit = 7): string[] {
  const { hits, unpriced } = search(ix, q, { condition: "all", sort: "relevance" });
  const seen = new Map<string, number>();
  const n = queryWords(q).length;
  for (const h of [...hits.slice(0, 160), ...unpriced.slice(0, 80)]) {
    const t = ix.words(h.i).slice(0, Math.max(n + 2, 4)).join(" ");
    if (ARABIC.test(t) && !ARABIC.test(q)) continue;
    seen.set(t, (seen.get(t) ?? 0) + 1);
  }
  return [...seen].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([t]) => t);
}

/** Car ads use 1 BHD, or a row of zeros, to say "call me". That is not a price. A product for 0.010 is a prize coupon. */
export function plausible(r: Pick<Row, "t" | "c" | "p">): number | null {
  if (r.p === null || r.p < 0.05) return null;
  if (r.c === "car" && (r.p < 200 || r.p > 400_000)) return null;
  // Solid gold at the price of a sandwich is a typing mistake.
  if (r.p < 8 && /\b(?:18|21|22|24) ?k(?:t|arat)?\b/i.test(r.t) && /\bgold\b/i.test(r.t) && !/plat|fill|tone|dip|vermeil|colou?r|leaf|flake|cream|mask|serum|oil|ml\b/i.test(r.t)) return null;
  return r.p;
}
