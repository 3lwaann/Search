import "server-only";
import { linkStores } from "../stores";
import { normalize, queryWords } from "../text";
import type { Hit, Region } from "../types";
import { getIndex, search, type Condition, type SearchOptions, type SearchResult } from "./catalog";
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
  store: string;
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
  stores: { id: string; count: number }[];
  /** Cheapest item in stock at a different store, for "x less than the next store" */
  next: { price: number; store: string } | null;
  strand: Pearl[];
  /** How many store pages would be read for today's price */
  live: number;
  links: { id: string; url: string }[];
}

export const PAGE = 30;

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
    store: one(p.store).replace(/[^a-z]/g, ""),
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
  const stocked = r.hits.filter((h) => h.inStock).sort((a, b) => a.price! - b.price!);
  const other = stocked.find((h) => h.store !== stocked[0].store);
  return {
    q,
    filters: f,
    corrected: r.corrected,
    ignored: r.ignored,
    total: r.hits.length,
    storeCount: new Set(r.hits.map((h) => h.store)).size,
    hits: r.hits.slice(offset, offset + PAGE),
    related: r.related.slice(0, 18),
    unpriced: r.unpriced.slice(0, 12),
    stores: r.stores,
    next: other ? { price: other.price!, store: other.store } : null,
    strand: thin(stocked).map((h) => ({ id: h.id, price: h.price!, store: h.store })),
    live: toRead(getIndex(), r).length,
    links: links(q, f.condition),
  };
}

/** At most 90 pearls. The cheapest and dearest always stay. */
function thin(hits: Hit[]): Hit[] {
  if (hits.length <= 90) return hits;
  const step = (hits.length - 1) / 89;
  return Array.from({ length: 90 }, (_, i) => hits[Math.round(i * step)]);
}

export function links(q: string, condition: Condition): { id: string; url: string }[] {
  const text = q.replace(/\bused\b/gi, "").trim() || q;
  const n = normalize(q);
  const list = condition === "all" ? [...linkStores(n, false), ...linkStores(n, true)] : linkStores(n, condition === "used");
  return [...new Map(list.map((s) => [s.id, { id: s.id, url: s.search!(text) }])).values()];
}
