// Joins catalogue files into the first one. For an item in several files the last checked copy wins.
//   npx tsx scripts/merge.ts data/catalog.jsonl.gz other.jsonl.gz

import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Row } from "../src/lib/types";

const files = process.argv.slice(2);
const newest = new Map<string, Row>();
for (const file of files) {
  for (const line of gunzipSync(readFileSync(file)).toString("utf8").split("\n")) {
    if (!line) continue;
    const row = JSON.parse(line) as Row;
    const old = newest.get(row.u);
    if (!old || (row.at ?? 0) > (old.at ?? 0)) newest.set(row.u, row);
  }
}
const rows = [...newest.values()].sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
writeFileSync(`${files[0]}.tmp`, gzipSync(rows.map((r) => JSON.stringify(r)).join("\n"), { level: 9 }));
renameSync(`${files[0]}.tmp`, files[0]);
console.log(`${rows.filter((r) => !r.d).length} items, ${rows.filter((r) => r.p !== null).length} with a price`);
