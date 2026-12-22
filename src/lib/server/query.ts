import "server-only";
import { linkStores, STORE, type Store } from "../stores";
import { normalize, queryWords } from "../text";
import type { Hit, Region } from "../types";
import { full, getIndex, search, type Condition, type Found, type Index, type SearchOptions, type SearchResult } from "./catalog";
import { ebayOn } from "./ebay";
import { toRead } from "./live";

export interface Filters {
  condition: Condition;
  region: Region | "";
  store: string;
  min: string;
  max: string;
  stock: boolean;
  sort: "price" | "price-desc" | "relevance";
}

export interface Pearl {
  id: string;
  price: number;
  shop: string;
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
  /** The cheapest price everywhere, in Bahrain, in the Gulf and in the world, and how many prices there are */
  places: { region: Region | ""; price: number | null; n: number }[];
  /** Cheapest item in stock at a different store, for "x less than the next store" */
  next: { price: number; store: string; shop: string } | null;
  strand: Pearl[];
  /** How many store pages would be read for today's price */
  live: number;
  links: StoreLink[];
  /** Sizes or years to narrow the search with */
  refine: string[];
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
    region: region === "bahrain" || region === "gulf" || region === "world" ? region : "",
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
    regions: f.region ? [f.region] : undefined,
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
  const stocked = r.hits.filter((h) => h.inStock).sort((a, b) => a.price! - b.price!);
  const other = stocked.find((h) => h.store !== stocked[0].store);
  return {
    q,
    filters: f,
    corrected: r.corrected,
    ignored: r.ignored,
    total: r.hits.length,
    storeCount: new Set(r.hits.map((h) => h.store)).size,
    hits: show(r.hits.slice(offset, offset + PAGE)),
    related: show(r.related.slice(0, 18)),
    unpriced: show(r.unpriced.slice(0, 12)),
    stores: r.stores.map((s) => ({ ...s, name: nameOf(s.id) })),
    places: places(f.region || f.store ? find(q, { ...f, region: "", store: "" }).hits : r.hits),
    next: other ? { price: other.price!, store: other.store, shop: nameOf(other.store) } : null,
    strand: thin(stocked).map((h) => ({ id: String(h.i), price: h.price!, shop: nameOf(h.store) })),
    live: toRead(ix, r).length + (ebayOn() ? 1 : 0),
    refine: refine(ix, q, r.hits),
    links: links(q, f.condition),
  };
}

function places(hits: Found[]): Payload["places"] {
  const out: Payload["places"] = (["", "bahrain", "gulf", "world"] as const).map((region) => ({ region, price: null, n: 0 }));
  for (const h of hits) {
    const near = STORE.get(h.store)!.region;
    for (const p of out) {
      if (p.region && p.region !== near) continue;
      p.n++;
      if (h.inStock && (p.price === null || h.price! < p.price)) p.price = h.price;
    }
  }
  return out;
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
      if (k && !taken.has(k) && (k !== "year" || ix.used(h.i))) count.set(w, (count.get(w) ?? 0) + 1);
    }
  }
  return [...count]
    .filter(([, n]) => n > 1 && n < hits.length)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w)
    .sort((a, b) => size(a) - size(b));
}
const size = (w: string) => parseFloat(w) * (w.endsWith("tb") ? 1000 : 1);

/** At most 90 pearls. The cheapest and dearest always stay. */
function thin(hits: Found[]): Found[] {
  if (hits.length <= 90) return hits;
  const step = (hits.length - 1) / 89;
  return Array.from({ length: 90 }, (_, i) => hits[Math.round(i * step)]);
}

export const toLink = (s: Store, url: string): StoreLink => ({ id: s.id, url, name: s.name, sells: s.sells, sellsAr: s.sellsAr, region: s.region });

export function links(q: string, condition: Condition): StoreLink[] {
  const text = q.replace(/\bused\b/gi, "").trim() || q;
  const n = normalize(q);
  const list = condition === "all" ? [...linkStores(n, false), ...linkStores(n, true)] : linkStores(n, condition === "used");
  return [...new Map(list.map((s) => [s.id, toLink(s, s.search!(text))])).values()];
}
