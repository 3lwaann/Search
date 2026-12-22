// Reads today's price straight from the store for the items a visitor is looking at.

import { extractPage } from "../extract";
import { STORE } from "../stores";
import type { Hit, Row } from "../types";
import { plausible, toHit, type Index, type SearchResult } from "./catalog";
import { openAllowed } from "./web";

const FRESH_MINUTES = 12 * 60;
const PER_STORE = 5;
const MAX_ITEMS = 24;
const running = new Map<string, Promise<void>>();

/** Items worth reading now: first those without a price, then cheap ones whose price is getting old. */
export function toRead(ix: Index, r: SearchResult): number[] {
  const minute = Date.now() / 60_000;
  const perStore = new Map<string, number>();
  const out: number[] = [];
  for (const h of [...r.unpriced, ...r.hits.slice(0, 30)]) {
    if (STORE.get(h.store)?.access !== "pages") continue;
    const row = ix.row(h.i);
    if (row.at && minute - row.at < FRESH_MINUTES) continue;
    const n = perStore.get(row.s) ?? 0;
    if (n >= PER_STORE) continue;
    perStore.set(row.s, n + 1);
    out.push(h.i);
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

async function readRow(row: Row) {
  const page = extractPage((await openAllowed(row.u, 9000)).body);
  if (page.title) row.t = page.title.replace(/\s*\|\s*iHerb$/, "").replace(/ for Sale in Bahrain.*$/i, "").slice(0, 220);
  if (page.gtin) row.g = page.gtin;
  row.p = page.rental ? null : page.price;
  row.p = plausible(row);
  row.k = page.inStock ? 1 : 0;
  row.at = Math.floor(Date.now() / 60_000);
  if (page.currency && page.currency !== "BHD") row.cur = page.currency;
  if (page.image) row.i = page.image;
}

/** Sends each item as soon as its store answers. Two pages at a time per store. */
export async function readLive(ix: Index, ids: number[], send: (h: Hit) => void): Promise<void> {
  const byStore = new Map<string, number[]>();
  for (const id of ids) byStore.set(ix.store(id), [...(byStore.get(ix.store(id)) ?? []), id]);
  await Promise.all(
    [...byStore.values()].flatMap((queue) => {
      const worker = async () => {
        for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
          const row = ix.row(id);
          let job = running.get(row.u);
          if (!job) {
            job = readRow(row).finally(() => running.delete(row.u));
            running.set(row.u, job);
          }
          try {
            await job;
            ix.changed(id, row);
            send(toHit(row, id));
          } catch {
            // The store did not answer. The item stays on the page without a new price.
          }
        }
      };
      return [worker(), worker()];
    }),
  );
}
