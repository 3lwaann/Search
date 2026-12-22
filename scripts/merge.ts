// Joins catalogue files into the first one.
//   npx tsx scripts/merge.ts data/catalog.jsonl.gz other.jsonl.gz
// A store read from a full list is taken whole from the file that read it last, so items the store removed go away.
// A store read page by page is joined item by item, and the last checked copy of each item wins.

import { readLines, writeLines } from "../src/lib/server/file";
import { STORE } from "../src/lib/stores";
import { tidy } from "../src/lib/tidy";
import type { Row } from "../src/lib/types";

const files = process.argv.slice(2);
const stores = new Map<string, Map<string, Row>[]>();
// The first file is the one that was just read, so its currency rates are the newest.
let rates: string | undefined;
files.forEach((file, n) => {
  for (const line of readLines(file)) {
    if (line.startsWith('{"rates"')) {
      rates ??= line;
      continue;
    }
    const row = JSON.parse(line) as Row;
    if (!STORE.has(row.s)) continue;
    const copies = stores.get(row.s) ?? files.map(() => new Map<string, Row>());
    stores.set(row.s, copies);
    const clean = tidy(row);
    if (clean) copies[n].set(row.u, clean);
  }
});

const newest = (copy: Map<string, Row>) => [...copy.values()].reduce((at, r) => Math.max(at, r.at ?? 0), copy.size ? 1 : 0);
const rows: Row[] = [];
for (const id of [...stores.keys()].sort()) {
  const copies = stores.get(id)!;
  if (STORE.get(id)!.access === "feed") {
    rows.push(...copies.reduce((best, c) => (newest(c) > newest(best) ? c : best)).values());
    continue;
  }
  const joined = new Map<string, Row>();
  for (const row of copies.flatMap((c) => [...c.values()])) {
    const old = joined.get(row.u);
    if (!old || (row.at ?? 0) > (old.at ?? 0)) joined.set(row.u, row);
  }
  rows.push(...joined.values());
}
writeLines(files[0], [...(rates ? [rates] : []), ...rows.map((r) => JSON.stringify(r))]);
console.log(`${rows.filter((r) => !r.d).length} items, ${rows.filter((r) => r.p !== null).length} with a price`);
