import "server-only";
import { cheaper } from "../posted";
import { linkStores, STORE, type Store } from "../stores";
import { normalize, queryWords } from "../text";
import type { Hit, Region } from "../types";
import { full, getIndex, search, type Condition, type Found, type Index, type SearchOptions, type SearchResult } from "./catalog";
import { ebayOn } from "./ebay";
import { toRead } from "./live";
import { TYRE } from "../match";

export interface Filters {
  condition: Condition;
  /** "" is not chosen: Bahrain when enough stores here have it, else everywhere */
  region: Region | "all" | "";
  store: string;
  min: string;
  max: string;
  stock: boolean;
  sort: "price" | "price-desc" | "relevance";
}

/** A store that is opened with a link to its own search */
export interface StoreLink {
  id: string;
  url: string;
  name: string;
  sells: string;
  sellsAr: string;
  region: Region;
}

export interface Payload {
  q: string;
  filters: Filters;
  corrected: string | null;
  ignored: string[];
  total: number;
  storeCount: number;
  hits: Hit[];
  related: Hit[];
  unpriced: Hit[];
  stores: { id: string; name: string; count: number }[];
  /** The place these results are from */
  region: Region | "all";
  /** The places that have it, for the switch */
  places: (Region | "all")[];
  /** Cheapest item in stock at a different store, for "x less than the next store" */
  next: { price: number; store: string; shop: string } | null;
  /** How many store pages would be read for today's price */
  live: number;
  links: StoreLink[];
  /** Sizes or years to narrow the search with */
  refine: string[];
  /** Most of these are cars, and their photos fill the tile */
  cars: boolean;
}

export const PAGE = 30;
const nameOf = (id: string) => STORE.get(id)?.name ?? "";

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function readFilters(p: Params, fallback: Condition = "new"): Filters {
  const condition = one(p.condition);
  const region = one(p.region);
  const sort = one(p.sort);
  const amount = (v: string) => (/^\d{1,7}(\.\d{1,3})?$/.test(v) ? v : "");
  return {
    condition: condition === "used" || condition === "all" || condition === "new" ? condition : fallback,
    region: region === "bahrain" || region === "gulf" || region === "world" || region === "all" ? region : "",
    store: one(p.store).replace(/[^a-z0-9-]/g, ""),
    min: amount(one(p.min)),
    max: amount(one(p.max)),
    stock: one(p.stock) === "1",
    sort: sort === "price-desc" || sort === "relevance" ? sort : "price",
  };
}

export const readQuery = (p: Params) => one(p.q).slice(0, 120).trim();

function options(f: Filters): SearchOptions {
  return {
    condition: f.condition,
    region: f.region === "all" || f.store ? undefined : f.region || "home",
    stores: f.store ? [f.store] : undefined,
    min: f.min ? Number(f.min) : undefined,
    max: f.max ? Number(f.max) : undefined,
    inStock: f.stock || undefined,
    sort: f.sort,
  };
}

export function find(q: string, f: Filters): SearchResult {
  // Searching for "used iphone" on the new page should still mean used.
  const condition = f.condition === "new" && queryWords(q).includes("used") ? "used" : f.condition;
  return search(getIndex(), q, options({ ...f, condition }));
}

export function payload(q: string, f: Filters, offset = 0): Payload {
  const r = find(q, f);
  const ix = getIndex();
  const show = (list: Found[]) => list.map((h) => full(ix, h));
  const stocked = r.hits.filter((h) => h.inStock).sort(cheaper);
  const other = stocked.find((h) => h.store !== stocked[0].store);
  return {
    q,
    filters: f,
    corrected: r.corrected,
    ignored: r.ignored.map((w) => w.replace(TYRE, (_, a: string, b: string, c: string) => `${a}/${b}${c.toUpperCase()}`)),
    total: r.hits.length,
    storeCount: new Set(r.hits.map((h) => h.store)).size,
    hits: show(r.hits.slice(offset, offset + PAGE)),
    related: show(r.related.slice(0, 18)),
    unpriced: show(r.unpriced.slice(0, 12)),
    stores: r.stores.map((s) => ({ ...s, name: nameOf(s.id) })),
    region: r.region,
    places: [...(["bahrain", "gulf", "world"] as const).filter((p) => r.places[p] > 0 || p === r.region), "all"],
    next: other ? { price: other.price!, store: other.store, shop: nameOf(other.store) } : null,
    live: toRead(ix, r).length + (ebayOn() && r.region !== "bahrain" && r.region !== "gulf" ? 1 : 0),
    refine: refine(ix, q, r.hits),
    cars: r.hits.filter((h) => ix.car(h.i)).length > r.hits.length / 2,
    links: links(q, f.condition),
  };
}

/** Sizes, capacities and model years that split the results, the most common first. */
function refine(ix: Index, q: string, hits: Found[]): string[] {
  if (hits.length < 4) return [];
  const asked = new Set(normalize(q).split(" "));
  const kind = (w: string) => /^\d+(\.\d+)?(gb|tb|inch|ml|kg|l|hz)$/.exec(w)?.[2] ?? (/^20[0-3]\d$/.test(w) ? "year" : null);
  const taken = new Set([...asked].map(kind).filter(Boolean));
  const count = new Map<string, number>();
  for (const h of hits.slice(0, 600)) {
    for (const w of new Set(ix.words(h.i))) {
      const k = kind(w);
      // "9Hz" is part of a model number, not a screen.
      if (k === "hz" && parseFloat(w) < 50) continue;
      if (k && !taken.has(k) && (k !== "year" || ix.used(h.i))) count.set(w, (count.get(w) ?? 0) + 1);
    }
  }
  return [...count]
    .filter(([, n]) => n > Math.min(hits.length, 600) * 0.015 && n > 1 && n < hits.length)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w)
    .sort((a, b) => size(a) - size(b));
}
const size = (w: string) => parseFloat(w) * (w.endsWith("tb") ? 1000 : 1);

export const toLink = (s: Store, url: string): StoreLink => ({ id: s.id, url, name: s.name, sells: s.sells, sellsAr: s.sellsAr, region: s.region });

export function links(q: string, condition: Condition): StoreLink[] {
  const text = q.replace(/\bused\b/gi, "").trim() || q;
  const n = normalize(q);
  const list = condition === "all" ? [...linkStores(n, false), ...linkStores(n, true)] : linkStores(n, condition === "used");
  return [...new Map(list.map((s) => [s.id, toLink(s, s.search!(text))])).values()];
}
