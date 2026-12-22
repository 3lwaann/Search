// Loads the catalogue once per server process and answers searches from memory.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { toBhd } from "../money";
import { STORE } from "../stores";
import { normalize, oneTypo, queryWords } from "../text";
import { isUsed, judge, sameProductKey, SYNONYMS, tooLow, tooLowForCar, usualPrice } from "../match";
import type { Hit, Region, Row } from "../types";

export interface Index {
  rows: Row[];
  titles: string[][];
  /** word -> row numbers, in order */
  posts: Map<string, number[]>;
  vocab: string[];
  /** barcode -> row number */
  codes: Map<string, number>;
  builtAt: number;
}

export function buildIndex(rows: Row[]): Index {
  const posts = new Map<string, number[]>();
  const codes = new Map<string, number>();
  const titles = rows.map((r, i) => {
    if (r.g) codes.set(r.g, i);
    const title = normalize(r.t).split(" ");
    const all = r.c ? [...title, ...normalize(r.c).split(" ")] : title;
    for (const w of new Set(all)) {
      if (!w) continue;
      const list = posts.get(w);
      if (list) list.push(i);
      else posts.set(w, [i]);
    }
    return title;
  });
  return { rows, titles, posts, vocab: [...posts.keys()].sort(), codes, builtAt: Date.now() };
}

export function parseCatalog(gz: Buffer): Row[] {
  const rows: Row[] = [];
  for (const line of gunzipSync(gz).toString("utf8").split("\n")) {
    if (!line) continue;
    const r = JSON.parse(line) as Row;
    if (r.d || !STORE.has(r.s)) continue;
    if (isUsed(r.t)) r.x = 1;
    r.p = plausible(r);
    rows.push(r);
  }
  return rows;
}

const REFRESH_MS = 6 * 60 * 60 * 1000;
const PUBLISHED = "https://raw.githubusercontent.com/3lwaann/Search/catalog/catalog.jsonl.gz";
let current: Index | null = null;
let nextLook = 0;

export function getIndex(): Index {
  if (!current) {
    const file = join(process.cwd(), "data", "catalog.jsonl.gz");
    current = buildIndex(existsSync(file) ? parseCatalog(readFileSync(file)) : []);
  }
  return current;
}

/**
 * Picks up the catalogue that the daily crawl publishes. Runs after a page has been sent, so nobody waits for it.
 * The bundled copy stays in use when this fails.
 */
export async function refreshCatalog(): Promise<void> {
  const url = process.env.CATALOG_URL ?? (process.env.VERCEL ? PUBLISHED : "");
  if (!url || Date.now() < nextLook) return;
  nextLook = Date.now() + REFRESH_MS;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000), cache: "no-store" });
    if (!res.ok) throw new Error(`it answered ${res.status}`);
    const rows = parseCatalog(Buffer.from(await res.arrayBuffer()));
    const newest = (list: Row[]) => list.reduce((n, r) => Math.max(n, r.at ?? 0), 0);
    if (rows.length > 1000 && newest(rows) > newest(getIndex().rows)) current = buildIndex(rows);
  } catch (e) {
    nextLook = Date.now() + 15 * 60_000;
    console.error(`Catalogue refresh failed: ${(e as Error).message}`);
  }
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
  if (ix.posts.has(w)) out.add(w);
  const one = singular(w);
  if (one && ix.posts.has(one)) out.add(one);
  if (ix.posts.has(`${w}s`) && !/\d/.test(w)) out.add(`${w}s`);
  for (const other of SYNONYMS[w] ?? []) if (ix.posts.has(other)) out.add(other);
  // Unfinished words, while typing: "samsu" finds samsung. Numbers must be exact.
  if (loose && !/\d/.test(w) && w.length >= 2) for (const p of prefixed(ix, w)) out.add(p);
  if (!out.size && !/\d/.test(w) && w.length >= 3) for (const p of prefixed(ix, w)) out.add(p);
  if (out.size) return { words: [...out] };
  if (w.length >= 4 && !/^\d/.test(w)) {
    let best: string | undefined;
    let count = 0;
    for (const v of ix.vocab) {
      if (Math.abs(v.length - w.length) > 1 || !oneTypo(w, v)) continue;
      const n = ix.posts.get(v)!.length;
      // People rarely miss the first letter, so "ophone" may become the very common "iphone", but "drone" must not become "prone".
      if (v[0] !== w[0] && n < ix.rows.length / 500) continue;
      if (n > count) [best, count] = [v, n];
    }
    if (best) return { words: [best], fixed: best };
  }
  return { words: [] };
}

function union(ix: Index, list: string[]): number[] {
  if (list.length === 1) return ix.posts.get(list[0])!;
  const set = new Set<number>();
  for (const w of list) for (const i of ix.posts.get(w)!) set.add(i);
  return [...set].sort((a, b) => a - b);
}

function intersect(a: number[], b: number[]): number[] {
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
  regions?: Region[];
  stores?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: "price" | "price-desc" | "relevance";
}

export interface SearchResult {
  /** What was searched for after fixing typing mistakes, when that changed anything */
  corrected: string | null;
  /** Words nothing matched, left out so the rest could still be found */
  ignored: string[];
  hits: Hit[];
  related: Hit[];
  /** Matches whose price has not been read yet */
  unpriced: Hit[];
  /** Number of matches in each store */
  stores: { id: string; count: number }[];
}

function earlier(row: Row): Hit["before"] {
  const last = row.h?.at(-1);
  if (!last || row.p === null || last[1] === row.p) return null;
  const price = toBhd(last[1], row.cur);
  return price === null ? null : { price, day: new Date(last[0] * 86_400_000).toISOString().slice(0, 10) };
}

export function toHit(row: Row, id: number): Hit {
  const store = STORE.get(row.s)!;
  const bhd = row.p === null ? null : toBhd(row.p, row.cur);
  return {
    id: String(id),
    store: row.s,
    title: row.t,
    url: row.u,
    image: row.i ?? null,
    price: bhd,
    was: row.o && bhd !== null ? toBhd(row.o, row.cur) : null,
    original: row.cur && row.p !== null ? { amount: row.p, currency: row.cur } : null,
    region: store.region,
    used: row.x === 1,
    inStock: row.k !== 0,
    checkedAt: row.at ? new Date(row.at * 60_000).toISOString() : null,
    before: earlier(row),
    tier: "match",
  };
}

/** Everything with a price in one store, in the store's own order. Items that can be bought now come first. */
export function ofStore(ix: Index, id: string): Hit[] {
  const hits = ix.rows.flatMap((r, i) => (r.s === id && r.p !== null ? [toHit(r, i)] : []));
  return collapse(ix, [...hits.filter((h) => h.inStock), ...hits.filter((h) => !h.inStock)]);
}

export function search(ix: Index, q: string, o: SearchOptions = {}): SearchResult {
  const asked = queryWords(q);
  const empty: SearchResult = { corrected: null, ignored: [], hits: [], related: [], unpriced: [], stores: [] };
  if (!asked.length) return empty;

  const used = asked.includes("used");
  const terms = asked.filter((w) => w !== "used");
  if (!terms.length) return empty;

  const ignored: string[] = [];
  const finalWords: string[] = [];
  const sets: { word: string; ids: number[]; any: Set<string> }[] = [];
  terms.forEach((w, n) => {
    const { words, fixed } = expand(ix, w, n === terms.length - 1 && terms.length > 1 && !ix.posts.has(w));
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
  const fromShelf = (word: string, i: number) => (/^(baby|kids|home)$/.test(word) && live.length >= 3) || (/^cars?$/.test(word) && ix.rows[i].c === "car");
  const inTitle = (i: number) => live.every((x) => ix.titles[i].some((w) => x.any.has(w)) || fromShelf(x.word, i));
  // Shops file odd things under a department, so an item found only that way waits behind real title matches.
  const strict = ids.reduce((n, i) => n + Number(inTitle(i)), 0) >= 5;
  const kept = finalWords.filter((w) => !ignored.includes(w));
  const hits: Hit[] = [];
  const related: Hit[] = [];
  const unpriced: Hit[] = [];
  const scores = new Map<string, number>();
  const counts = new Map<string, number>();

  for (const i of ids) {
    const row = ix.rows[i];
    if (condition === "used" && row.x !== 1) continue;
    if (condition === "new" && row.x === 1) continue;
    const hit = toHit(row, i);
    if (o.regions?.length && !o.regions.includes(hit.region)) continue;
    const toyCar = live.length === 1 && /^cars?$/.test(live[0].word) && row.c !== "car";
    const verdict = toyCar || (strict && !inTitle(i)) ? { tier: "related" as const, reason: "department" as const } : judge(kept, ix.titles[i]);
    hit.tier = verdict.tier;
    hit.reason = verdict.reason;
    if (hit.tier === "match") counts.set(row.s, (counts.get(row.s) ?? 0) + 1);
    scores.set(hit.id, score(kept, ix.titles[i]));
    if (hit.price === null) {
      // Used ads often say "call for price", so those stay visible even after the page was read.
      if (hit.tier === "match" && (row.at === undefined || row.x === 1)) unpriced.push(hit);
    } else (hit.tier === "match" ? hits : related).push(hit);
  }

  const floor = tooLow(kept, hits.filter((h) => h.inStock).map((h) => h.price!));
  // The filters come after the price check, so narrowing a search can never let a suspicious price back in.
  const wanted = (h: Hit) =>
    (!o.stores?.length || o.stores.includes(h.store)) &&
    (!o.inStock || h.inStock) &&
    (h.price === null || ((o.min === undefined || h.price >= o.min) && (o.max === undefined || h.price <= o.max)));
  const usual = usualPrice(hits.filter((h) => ix.rows[Number(h.id)].c === "car").map((h) => h.price!));
  const suspect = (h: Hit) => h.price! < floor || (ix.rows[Number(h.id)].c === "car" && tooLowForCar(ix.titles[Number(h.id)], h.price!, usual));
  const main = hits.filter((h) => !suspect(h) && wanted(h));
  const close = [...related, ...hits.filter(suspect).map((h) => ({ ...h, tier: "related" as const, reason: "low-price" as const }))].filter(wanted);

  const byScore = (a: Hit, b: Hit) => scores.get(b.id)! - scores.get(a.id)!;
  const byPrice = (a: Hit, b: Hit) => Number(b.inStock) - Number(a.inStock) || a.price! - b.price! || byScore(a, b);
  const order =
    o.sort === "relevance"
      ? (a: Hit, b: Hit) => byScore(a, b) || byPrice(a, b)
      : o.sort === "price-desc"
        ? (a: Hit, b: Hit) => Number(b.inStock) - Number(a.inStock) || b.price! - a.price!
        : byPrice;

  const corrected = finalWords.join(" ");
  return {
    corrected: finalWords.length + ignored.filter((w) => !finalWords.includes(w)).length === terms.length && terms.some((w) => !finalWords.includes(w) && !ignored.includes(w)) ? corrected : null,
    ignored,
    hits: collapse(ix, main.sort(order)),
    related: collapse(ix, close.sort(byPrice)),
    unpriced: unpriced.filter(wanted).sort(byScore),
    stores: [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
  };
}

function collapse(ix: Index, hits: Hit[]): Hit[] {
  const first = new Map<string, Hit>();
  const out: Hit[] = [];
  for (const h of hits) {
    // Two used items are never the same item.
    const key = h.used ? h.id : `${h.store} ${h.price} ${h.inStock} ${sameProductKey(ix.titles[Number(h.id)])}`;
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

/** Search words people are likely to be typing, taken from real product titles. */
export function suggest(ix: Index, q: string, limit = 7): string[] {
  const { hits, unpriced } = search(ix, q, { condition: "all", sort: "relevance" });
  const seen = new Map<string, number>();
  const n = queryWords(q).length;
  for (const h of [...hits.slice(0, 160), ...unpriced.slice(0, 80)]) {
    const t = normalize(h.title).split(" ").slice(0, Math.max(n + 2, 4)).join(" ");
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
