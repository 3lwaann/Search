// Loads the catalogue once per server process and answers searches from memory.

import { join } from "node:path";
import { GOODS } from "../goods";
import { isScaleModel, leastPrice, partPrice, SIDE_SHOPS, SIDE_SHOPS_FOR_CLOTHES, SIDE_SHOPS_FOR_THINGS } from "../kinds";
import { STORE } from "../stores";
import { arabicTypo, normalize, oneTypo, queryWords, slip, sound, twoTypos } from "../text";
import { setRates, type Rates } from "../money";
import { cheaper } from "../posted";
import { facts, type Facts } from "./facts";
import { complete, LOOSE, type Phrase } from "./phrases";
import { readLines } from "./file";
import { toHit } from "./hit";
import { byStore, inMemory, isPacked, openPacked, type Index } from "./shelf";
import { MAKER, changesModel, isChoice, isUsed, judge, onlyLooksUsed, sameProductKey, SHOE_MODELS, SYNONYMS, TYRE, tooLow, tooLowForCar, usualPrice } from "../match";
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
  // "Mattres" is a mattress, not the one of a word nobody writes.
  if (w.endsWith("s") && !w.endsWith("ss") && ix.count(`${w}s`) > ix.count(w) * 8 + 50) return { words: [`${w}s`], fixed: `${w}s` };
  const out = new Set<string>();
  if (ix.count(w)) out.add(w);
  // "Googles" are goggles, and a "beat" is not Beats.
  if (out.size && (MAKER.test(w) || w === "crocs")) return { words: [w, ...(SYNONYMS[w] ?? [])] };
  const one = singular(w);
  // "Sonos" is a name, not more than one "sono".
  if (one && ix.count(one) >= (out.size ? 1 : 30)) out.add(one);
  if (ix.count(`${w}s`) && !/\d/.test(w)) out.add(`${w}s`);
  for (const other of SYNONYMS[w] ?? []) if (ix.count(other)) out.add(other);
  // Some shops write only "256".
  const bare = /^(64|128|256|512)gb$/.exec(w)?.[1];
  if (bare && ix.count(bare)) out.add(bare);
  // Unfinished words, while typing: "samsu" finds samsung. Numbers must be exact.
  if (loose && !/\d/.test(w) && w.length >= 2) for (const p of prefixed(ix, w)) out.add(p);
  if (!out.size && !/\d/.test(w) && w.length >= 3) {
    const likely = prefixed(ix, w);
    const all = likely.reduce((n, p) => n + ix.count(p), 0);
    const main = likely.find((p) => ix.count(p) > all * 0.7);
    if (main) return { words: likely, fixed: main };
    for (const p of likely) out.add(p);
  }
  if (out.size) return { words: [...out] };
  const fixed = respelled(ix, w);
  return fixed ? { words: queryWords(fixed).filter((x) => ix.count(x)), fixed } : { words: [] };
}

const spelled = new WeakMap<Index, Map<string, string | undefined>>();

/** The word that was probably meant. A rare word can be a shop's own typing mistake, so a far more common one close to it counts as well. */
function respelled(ix: Index, w: string): string | undefined {
  if (w.length < 4 || /\d/.test(w)) return undefined;
  let before = spelled.get(ix);
  if (!before || before.size > 5000) spelled.set(ix, (before = new Map()));
  if (!before.has(w)) before.set(w, meant(ix, w));
  return before.get(w);
}

function meant(ix: Index, w: string): string | undefined {
  const own = ix.count(w);
  const known = arabicTypo(w);
  if (known && ix.count(known.split(" ")[0]) >= own * 8) return known;
  const said = sound(w);
  const like = (v: string) => said.length > 2 && sound(v) === said;
  let best: string | undefined;
  let top = 0;
  for (let k = 0; k < ix.vocab.length; k++) {
    const v = ix.vocab[k];
    if (Math.abs(v.length - w.length) > 2 || v.length < 4 || v === w) continue;
    const n = ix.countAt(k);
    // Knoll, Landes and Cuore are rare here but right, so a word that exists only gives way to a very common one.
    if (n < own * 8 || (own && n < ix.size / 2000)) continue;
    // People rarely miss the first letter, so "ophone" may become the very common "iphone", but "drone" must not become "prone".
    const first = v[0] === w[0];
    if (!first && n < ix.size / 500 && !like(v)) continue;
    // "Prado" is a word of its own, not a wrong "Prada".
    const one = slip(w, v);
    const close = own && (w.length < 6 || one < 1) ? 0 : one;
    const chance = Math.max(close, like(v) ? (one ? 8 : 6) : 0) || (!own && first && w.length >= 8 && twoTypos(w, v) && (like(v) || oneTypo(said, sound(v))) ? 0.1 : 0);
    if (n * chance > top) [best, top] = [v, n * chance];
  }
  return best;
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
  /** A car ad that is most likely sold */
  old?: true;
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
  const lead = new Set(first.filter((i) => !ix.old(i)));
  const now: Found[] = [];
  const old: Found[] = [];
  const out: Found[] = [];
  for (let [i, end] = ix.range(id); i < end; i++) {
    const price = ix.price(i);
    if (price !== null && !lead.has(i)) (!ix.inStock(i) ? out : ix.old(i) ? old : now).push({ i, store: id, price, inStock: ix.inStock(i), tier: "match" });
  }
  const top = first.flatMap((i): Found[] => {
    const price = ix.price(i);
    return price === null || ix.old(i) ? [] : [{ i, store: id, price, inStock: ix.inStock(i), tier: "match" }];
  });
  return collapse(ix, [...top, ...now, ...old, ...out]);
}

/** For these the other word says more than the searched one: a MacBook is a laptop, but not every laptop is one. */
const KEEP_WORDS = new Set("laptop phone mobile smartphone screen earbuds perfume drone conditioner sandals".split(" "));

/** Very wide searches look closely at this many products, the cheapest first. */
const CLOSE_LOOK = 60_000;
/** So many prices in Bahrain are enough to show those first. */
const ENOUGH = 4;
const near = (store: string): Region => STORE.get(store)!.region;

/** Hardly anything found: the search is tried again with the likely spelling, and that answer is taken when it brings far more. */
function respell(ix: Index, asked: string[], found: SearchResult, o: SearchOptions): SearchResult {
  const total = (r: SearchResult) => r.places.bahrain + r.places.gulf + r.places.world + r.unpriced.length;
  const n = total(found);
  if (n >= 30 || !asked.length) return found;
  const words = asked.map((w) => respelled(ix, w) ?? w);
  // Read as a new search, so "playstaton 5" also becomes PS5.
  const again = queryWords(words.join(" "));
  if (again.join(" ") === asked.join(" ")) return found;
  const better = searchWords(ix, again, o);
  return total(better) >= Math.max(5, n * 4) ? { ...better, corrected: better.corrected ?? again.join(" ") } : found;
}

/** Nobody sells the model: the ones nearest to it by number come first, then the cases and parts with its name. */
function nearest(ix: Index, asked: string[], found: SearchResult, o: SearchOptions): SearchResult {
  const model = asked.find((w) => /\d/.test(w) && !isChoice(w));
  if (found.hits.length || found.unpriced.length || !model || asked.length < 2) return found;
  const [, before, number] = /^(\D*)(\d+)/.exec(model)!;
  const same = new RegExp(`^${before}(\\d{1,4})[aest]?$`);
  const name = asked.filter((w) => !/\d/.test(w) && !changesModel(w, []));
  // The number stands right after the name: "Pixel 9", "GoPro Hero 13", not "8 million pixels".
  const far = (h: Found) => ix.words(h.i).reduce((n, w, i, all) => (name.includes(all[i - 1]) || name.includes(all[i - 2]) ? Math.min(n, Math.abs(Number(same.exec(w)?.[1] ?? Infinity) - Number(number))) : n), Infinity);
  const least = leastPrice(asked);
  if (!name.length) return found;
  const others = [...searchWords(ix, name, { ...o, region: o.region === "home" ? undefined : o.region, sort: "price" }).hits, ...found.related.filter((h) => h.reason === "other-model")].filter((h) => h.inStock && h.price! >= least);
  const by = new Map(others.map((h) => [h.i, { h, d: far(h) }]));
  const close = [...by.values()].filter((x) => x.d <= 5).sort((a, b) => a.d - b.d).slice(0, 12).map(({ h }): Found => ({ ...h, tier: "related", reason: "other-model" }));
  if (!close.length) return found;
  const shown = new Set(close.map((h) => h.i));
  return { ...found, related: [...close, ...found.related.filter((h) => !shown.has(h.i))] };
}

const latest = new WeakMap<Index, Map<string, SearchResult>>();

/** The last few answers are kept: the page, "show more" and the stores read live ask for the same one after the other. */
export function search(ix: Index, q: string, o: SearchOptions = {}): SearchResult {
  const asked = queryWords(q);
  const key = JSON.stringify([asked, o.condition ?? null, o.region ?? null, o.stores ?? null, o.min ?? null, o.max ?? null, !!o.inStock, o.sort ?? "price"]);
  let kept = latest.get(ix);
  if (!kept) latest.set(ix, (kept = new Map()));
  const found = kept.get(key) ?? nearest(ix, asked, searchAll(ix, asked, o), o);
  kept.delete(key);
  kept.set(key, found);
  if (kept.size > 8) kept.delete(kept.keys().next().value!);
  return found;
}

function searchAll(ix: Index, asked: string[], o: SearchOptions): SearchResult {
  const all = respell(ix, asked, searchWords(ix, asked, o), o);
  if (all.hits.length || (all.unpriced.length && !all.ignored.some(isChoice)) || asked.length > 8) return all;
  // The model is here, but not in this size or colour.
  const choices = asked.filter(isChoice);
  if (choices.length && choices.length < asked.length && !o.stores?.length && o.min === undefined && o.max === undefined) {
    for (const drop of [...choices.map((w) => [w]), choices]) {
      // Without its size, a car tyre could also be one for a bicycle.
      const car = drop.some((w) => TYRE.test(w)) && !asked.includes("car") ? ["car"] : [];
      const r = searchWords(ix, [...car, ...asked.filter((w) => !drop.includes(w))], o);
      if (r.hits.length) return { ...r, ignored: [...r.ignored, ...drop] };
    }
  }
  if (asked.length < 4) return all;
  // Too many words for any one title. Leave out the one word that brings back the most, but never a model number or a "Pro".
  let best = all;
  let left = "";
  for (const w of asked) {
    if (/\d/.test(w) || changesModel(w, []) || leastPrice([w]) > 0) continue;
    const r = searchWords(ix, asked.filter((x) => x !== w), o);
    if (r.hits.length > best.hits.length) [best, left] = [r, w];
  }
  return left ? { ...best, ignored: [...best.ignored, left] } : all;
}

function searchWords(ix: Index, asked: string[], o: SearchOptions): SearchResult {
  const empty: SearchResult = { corrected: null, ignored: [], hits: [], related: [], unpriced: [], stores: [], region: "all", places: { bahrain: 0, gulf: 0, world: 0 } };
  if (!asked.length) return empty;

  const used = asked.includes("used");
  // Shoe shops only write who a shoe is for when it is not for men.
  const forMen = asked.some((w) => SHOEMAKER.test(w)) && asked.some((w) => MEN.test(w)) && asked.length > 2;
  const terms = asked.filter((w) => w !== "used" && !(forMen && MEN.test(w)));
  if (!terms.length) return empty;

  const ignored: string[] = [];
  const sets: { word: string; asked: string; ids: Ids; any: Set<string> }[] = [];
  const maker = terms.some((w) => /^(shoes?|sneakers?|trainers)$/.test(w)) ? SHOE_MODELS[terms.find((w) => SHOE_MODELS[w]) ?? ""] : undefined;
  terms.forEach((w, n) => {
    const { words, fixed } = expand(ix, w, n === terms.length - 1 && terms.length > 1 && !ix.count(w));
    if (maker && /^(shoes?|sneakers?|trainers)$/.test(w)) words.push(...maker.filter((m) => ix.count(m) && !terms.includes(m)));
    // "Samsung S24 Ultra" without the word Galaxy is one as well.
    if (w === "galaxy" && terms.length > 1 && !terms.includes("samsung") && ix.count("samsung")) words.push("samsung");
    if (/^1[1-7]$/.test(w) && terms.some((x) => /^(ipad|macbook|laptop)$/.test(x))) words.push(...[`${w}inch`, `${w}.3inch`, `${w}.6inch`].filter((x) => ix.count(x)));
    if (w === "cup" && terms.includes("stanley")) words.push(...["quencher", "tumbler"].filter((x) => ix.count(x)));
    if (!words.length) return ignored.push(w);
    sets.push({ word: fixed ?? w, asked: w, ids: union(ix, words), any: new Set(words) });
  });
  if (!sets.length) return { ...empty, ignored };

  // When not all words fit together, the size or the colour goes first, then the model number, and the name goes last.
  // A word that was a guess gives way to the ones that were typed right.
  const rank = (s: (typeof sets)[number]) => (isChoice(s.word) ? 3 : /\d/.test(s.word) ? 2 : s.word !== s.asked ? 1 : 0);
  const byWeight = [...sets].sort((a, b) => rank(a) - rank(b) || a.ids.length - b.ids.length);
  const together = (list: typeof sets) => {
    const dropped = new Set<(typeof sets)[number]>();
    let ids = list[0].ids;
    for (const s of list.slice(1)) {
      const next = intersect(ids, s.ids);
      // A word that empties the list is dropped, and the page says so.
      if (next.length) ids = next;
      else dropped.add(s);
    }
    return { ids, dropped };
  };
  let { ids, dropped } = together(byWeight);
  // "Omron blood pressure" without an Omron one: a blood pressure monitor, not everything by Omron.
  if ([...dropped].filter((x) => rank(x) < 2).length > 1) {
    const rest = together(byWeight.slice(1));
    if (!rest.dropped.size) ({ ids, dropped } = { ids: rest.ids, dropped: new Set([byWeight[0]]) });
  }
  // A model nobody sells: what is left of the name is something else by the same maker.
  const noModel = [...ignored, ...[...dropped].map((x) => x.asked)].some((w) => /\d/.test(w) && !isChoice(w)) || (ignored.length > 0 && sets.length - dropped.size === 1);
  for (const x of dropped) ignored.push(x.asked);

  const condition = o.condition ?? (used ? "used" : "new");
  const live = sets.filter((x) => !dropped.has(x));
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
  const kept = live.map((x) => x.word);
  const hits: Found[] = [];
  const related: Found[] = [];
  const unpriced: Found[] = [];
  const scores = new Map<number, number>();
  const counts = new Map<string, number>();
  const thing = leastPrice(kept) > 0;
  const toys = live.length === 1 && /^cars?$/.test(live[0].word);

  // A shop may write "bicycle" for "bike". The checks on a name then read it the way it was searched.
  const same = new Map<string, string>();
  for (const x of live) if (ix.count(x.word) && !KEEP_WORDS.has(x.word) && !/\d/.test(x.word)) for (const w of x.any) if (w !== x.word && w !== "samsung") same.set(w, x.word);

  for (const i of allowed) {
    const own = ix.words(i);
    const title = same.size ? own.map((w) => same.get(w) ?? w) : own;
    const verdict = (toys && !ix.car(i)) || (strict && !inTitle(i, title)) || (thing && isScaleModel(title)) ? { tier: "related" as const, reason: "department" as const } : judge(kept, title);
    const hit: Found = { i, store: ix.store(i), price: ix.price(i), inStock: ix.inStock(i), ...(ix.old(i) ? { old: true as const } : {}), ...verdict };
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
  const side = new Set((thing ? SIDE_SHOPS_FOR_THINGS : kept.some((w) => CLOTHES.test(w)) ? SIDE_SHOPS_FOR_CLOTHES : SIDE_SHOPS).map((g): string => GOODS[g][0]));
  const from = new Map<string, number>();
  for (const h of hits) from.set(STORE.get(h.store)!.sells, (from.get(STORE.get(h.store)!.sells) ?? 0) + 1);
  for (const sells of from.keys()) if (!side.has(sells) || hits.length < 12 || from.get(sells)! / hits.length > (thing ? 0.3 : 0.2)) side.delete(sells);
  if (hits.length >= 12 && [...from.keys()].some((x) => side.has(x))) {
    const stay = hits.filter((h) => !side.has(STORE.get(h.store)!.sells) || ix.used(h.i));
    for (const h of hits) if (side.has(STORE.get(h.store)!.sells) && !ix.used(h.i)) related.push({ ...h, tier: "related", reason: "department" });
    hits.splice(0, hits.length, ...stay);
  }

  // Arabic has one word for a watch and a clock. A furniture shop sells clocks.
  if (kept.includes("watch")) {
    const clocks = new Set(hits.filter((h) => STORE.get(h.store)!.sells === GOODS.home[0] || STORE.get(h.store)!.sells === GOODS.furniture[0]));
    if (clocks.size && hits.length - clocks.size >= 3) {
      for (const h of clocks) related.push({ ...h, tier: "related", reason: "department" });
      hits.splice(0, hits.length, ...hits.filter((h) => !clocks.has(h)));
    }
  }

  // Fifteen millilitres out of a big bottle are a try, not the perfume.
  if (!kept.some((w) => TRY.test(w))) {
    const ml = (h: Found) => ix.words(h.i).reduce((n, w) => Math.max(n, Number(/^(\d+(?:\.\d+)?)ml$/.exec(w)?.[1] ?? 0)), 0);
    const tries = new Set(hits.filter((h) => { const n = ml(h); return n > 0 && n <= 15 && !ix.words(h.i).some((w) => SMALL_BY_NATURE.test(w)); }));
    if (tries.size && hits.filter((h) => ml(h) >= 40).length >= 3) {
      for (const h of tries) related.push({ ...h, tier: "related", reason: "part" });
      hits.splice(0, hits.length, ...hits.filter((h) => !tries.has(h)));
    }
  }

  // Shoes and clothes for a baby cost half, and are not what someone who names only the thing is after.
  if (kept.some((w) => SHOEMAKER.test(w) || WORN.test(w)) && !kept.some((w) => LITTLE.test(w))) {
    const little = new Set(hits.filter((h) => ix.words(h.i).some((w, n, all) => (LITTLE.test(w) && !(/^girls?$/.test(w) && all[n - 1] === "boss")) || (forMen && WOMEN.test(w)))));
    if (little.size && hits.length - little.size >= 3) {
      for (const h of little) related.push({ ...h, tier: "related", reason: "kids" });
      hits.splice(0, hits.length, ...hits.filter((h) => !little.has(h)));
    }
  }
  // The lotion with the name of a perfume is not the perfume.
  if (!kept.some((w) => LOTION.test(w))) {
    const lotion = new Set(hits.filter((h) => { const t = ix.words(h.i); return t.some((w) => LOTION.test(w)) && !t.some((w) => SCENT.test(w)); }));
    if (lotion.size && lotion.size < hits.length && (kept.some((w) => PERFUME.test(w)) || hits.filter((h) => ix.words(h.i).some((w) => SCENT.test(w))).length >= Math.max(3, hits.length * 0.4))) {
      for (const h of lotion) related.push({ ...h, tier: "related", reason: "part" });
      hits.splice(0, hits.length, ...hits.filter((h) => !lotion.has(h)));
    }
  }
  if (noModel) for (const h of hits.splice(0)) related.push({ ...h, tier: "related", reason: "other-model" });
  // Without "phone", what is left of "Nothing phone" is something else.
  if ([...dropped].some((x) => leastPrice([x.word]) > 0) || ignored.some((w) => leastPrice([w]) > 0)) for (const h of hits.splice(0)) related.push({ ...h, tier: "related", reason: "department" });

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
  const byPrice = (a: Found, b: Found) => Number(b.inStock) - Number(a.inStock) || cheaper(a, b) || byScore(a, b);
  const order =
    o.sort === "relevance"
      ? (a: Found, b: Found) => byScore(a, b) || byPrice(a, b)
      : o.sort === "price-desc"
        ? (a: Found, b: Found) => Number(b.inStock) - Number(a.inStock) || Number(!!a.old) - Number(!!b.old) || b.price! - a.price!
        : byPrice;

  return {
    corrected: live.some((x) => x.word !== x.asked) ? sets.map((x) => (dropped.has(x) ? x.asked : x.word)).join(" ") : null,
    ignored,
    hits: collapse(ix, main.sort(order)),
    related: collapse(ix, close.sort(byPrice)),
    unpriced: unpriced.filter((h) => wanted(h) && here(h)).sort((a, b) => Number(!!a.old) - Number(!!b.old) || byScore(a, b)),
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

const SHOEMAKER = /^(nike|adidas|jordan|newbalance|asics|puma|crocs|vans|converse|skechers|reebok|birkenstock|ugg|timberland)$/;
const CLOTHES = /^(caps?|belts?|hoodies?|jeans|jackets?|coats?|dress|dresses|shirts?|tshirts?|polo|pants|trousers|shorts|pyjamas?|pajamas?|sweaters?|sweatshirts?|swimsuits?|bikini|sandals|sneakers|trainers|abayas?|thobes?)$/;
/** What people wear or use at a size of their own */
const WORN = /^(hoodies?|jeans|jackets?|coats?|dress|dresses|shirts?|tshirts?|polo|pants|trousers|shorts|pyjamas?|pajamas?|sweaters?|sweatshirts?|socks|swimsuits?|bikini|boots|sandals|slippers|sneakers|trainers|cap|gloves|tracksuits?|toothbrush|racket|helmet|bike|bicycle|mat|thobe|abaya)$/;
const MEN = /^(men|mens|man)$/;
const WOMEN = /^(women|womens|woman|ladies|girls?)$/;
const SCENT = /^(edp|edt|parfum|perfume|cologne|extrait)$/;
const LOTION = /^(lotion|deodorant|shower|gel|aftershave|balm|candle|cream|soap|shampoo|scrub|mist|diffuser|freshener)$/;
/** Names that are perfumes and nothing else */
const PERFUME = /^(creed|aventus|sauvage|amouage|kurkdjian|lattafa|xerjoff|afnan|armaf|rasasi|ajmal)$/;
const LITTLE = /^(infants?|toddlers?|bab(?:y|ies)|crib|child|children|childrens|kids?|junior|juniors|boys?|girls?|youth)$/;
/** Someone who asks for a size, or for a small one, gets it. */
const TRY = /^(\d+ml|decants?|samples?|mini|travel|vials?|testers?|oils?|roll|rollon|attar)$/;
/** Sold in a few millilitres everywhere */
const SMALL_BY_NATURE = /^(oils?|attar|roll|rollon|cpo|serum|mascara|eyeliner|liner|polish|lip|lipstick|gloss|tint|drops?|glue|nail|concealer|primer|lash|brow|eye|set|pack|pieces|\d+x|x)$/;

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

/** Hardly anyone sells a new Toyota online, but hundreds of used ones are for sale here. Then the search opens on those. */
export function usualCondition(ix: Index, q: string): Condition {
  const name = normalize(q);
  // The name of a car maker means a car, not a key ring.
  if ((ix.facts.brands as Facts["brands"]).some((b) => b.n >= 20 && normalize(b.name) === name)) return "used";
  if (search(ix, q, { condition: "new", region: "home" }).region === "bahrain") return "new";
  const used = search(ix, q, { condition: "used", region: "home" });
  return used.region !== "bahrain" ? "new" : ix.car(used.hits[0].i) ? "used" : "all";
}

/** The lowest price for a search the way the page would open, with a photo. */
export function glance(ix: Index, q: string): { price: number | null; image: string | null; found: boolean } {
  const { hits, corrected, ignored } = search(ix, q, { condition: usualCondition(ix, q), region: "home" });
  const stocked = hits.filter((h) => h.inStock);
  let image: string | null = null;
  for (const h of stocked.slice(0, 5)) if ((image = full(ix, h).image)) break;
  return { price: stocked[0]?.price ?? null, image, found: stocked.length > 0 && !corrected && !ignored.length };
}

/** What someone is likely to be typing. A search too special for the list is finished with the names of products that fit. */
export function suggest(ix: Index, q: string, limit = 7): Phrase[] {
  const all = ix.facts.phrases as Phrase[];
  // Without a price worked out before, at least the words must be in the catalogue.
  const fits = (text: string) => complete(all, text, limit * 3).filter(([t, , price]) => price !== undefined || queryWords(t).every((w) => ix.count(w))).slice(0, limit);
  const list = fits(q);
  // Someone who types Arabic also finds what only has an English name.
  const english = ARABIC.test(q) ? normalize(q) : "";
  if (list.length < 3 && english && !ARABIC.test(english)) for (const p of fits(english)) if (list.length < limit && !list.includes(p)) list.push(p);
  if (list.length > 1 || q.trim().length < 4) return list;
  // Nothing prepared fits, so the search itself answers: what was typed, spelled right, and what the titles add to it.
  const found = search(ix, q, { condition: usualCondition(ix, q), region: "home", sort: "relevance" });
  const words = queryWords(found.corrected ?? q);
  const seen = new Map<string, { n: number; low?: Found }>();
  const lower = (a: Found | undefined, b: Found) => (b.inStock && (!a || cheaper(b, a) < 0) ? b : a);
  let lowest: Found | undefined;
  for (const h of found.hits) lowest = lower(lowest, h);
  for (const h of found.hits.slice(0, 160)) {
    const title = ix.words(h.i);
    const first = words.map((w) => title.findIndex((x) => x.startsWith(w)));
    // The words have to be near the front, or the first four say nothing about what was typed.
    if (first.some((at) => at < 0 || at > 5)) continue;
    const named = title.slice(0, Math.max(words.length + 2, 4, Math.max(...first) + 1));
    while (named.length > words.length && (named.at(-1)!.length < 2 || (LOOSE.has(named.at(-1)!) && !words.includes(named.at(-1)!)))) named.pop();
    // "Apple iPhone 17" adds nothing to "iPhone 17".
    if (named.every((w) => words.includes(w) || MAKER.test(w))) continue;
    const t = named.join(" ");
    if (ARABIC.test(t) && !ARABIC.test(q)) continue;
    const s = seen.get(t) ?? { n: 0 };
    seen.set(t, { n: s.n + 1, low: lower(s.low, h) });
  }
  const phrase = (text: string, n: number, h?: Found): Phrase => (h ? [text, n, h.price!, full(ix, h).image] : [text, n]);
  const typed = found.corrected ?? q.trim();
  // Half a word is not offered back.
  const first = lowest && !list.length && queryWords(typed).every((w) => ix.count(w)) ? [phrase(typed, found.hits.length, lowest)] : [];
  return [...list, ...first, ...[...seen].filter(([, s]) => s.low).sort((a, b) => b[1].n - a[1].n).map(([t, s]) => phrase(t, s.n, s.low))].slice(0, limit);
}

/** Car ads use 1 BHD, or a row of zeros, to say "call me". That is not a price. A product for 0.010 is a prize coupon. */
export function plausible(r: Pick<Row, "t" | "c" | "p">): number | null {
  if (r.p === null || r.p < 0.05) return null;
  if (r.c === "car" && (r.p < 200 || r.p > 400_000)) return null;
  // Solid gold at the price of a sandwich is a typing mistake.
  if (r.p < 8 && /\b(?:18|21|22|24) ?k(?:t|arat)?\b/i.test(r.t) && /\bgold\b/i.test(r.t) && !/plat|fill|tone|dip|vermeil|colou?r|leaf|flake|cream|mask|serum|oil|ml\b/i.test(r.t)) return null;
  return r.p;
}
