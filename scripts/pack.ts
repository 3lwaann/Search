// Turns data/catalog.jsonl.gz into the index the site opens, in data/index. Runs before every build.
//   npx tsx scripts/pack.ts

import { readFileSync } from "node:fs";
import { parseCatalog } from "../src/lib/server/catalog";
import { facts } from "../src/lib/server/facts";
import { byStore, pack } from "../src/lib/server/shelf";

const start = Date.now();
const rows = byStore(parseCatalog(readFileSync("data/catalog.jsonl.gz")));
const newest = rows.reduce((n, r) => Math.max(n, r.at ?? 0), 0);
pack("data/index", rows, `${newest}-${rows.length}`, { ...facts(rows) });
console.log(`Index of ${rows.length.toLocaleString("en-US")} products made in ${((Date.now() - start) / 1000).toFixed(1)} s`);
