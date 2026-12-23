// Turns data/catalog.jsonl.gz into the index the site opens, in data/index. Runs before every build.
//   npx tsx scripts/pack.ts

import { glance, parseCatalog } from "../src/lib/server/catalog";
import { facts, type Facts } from "../src/lib/server/facts";
import { readLines } from "../src/lib/server/file";
import type { Phrase } from "../src/lib/server/phrases";
import { addFacts, byStore, openPacked, pack } from "../src/lib/server/shelf";

const DIR = "data/index";
const start = Date.now();
const took = () => ((Date.now() - start) / 1000).toFixed(1);
{
  const rows = byStore(parseCatalog(readLines("data/catalog.jsonl.gz")));
  const newest = rows.reduce((n, r) => Math.max(n, r.at ?? 0), 0);
  pack(DIR, rows, `${newest}-${rows.length}`, { ...facts(rows) });
  console.log(`Index of ${rows.length.toLocaleString("en-US")} products made in ${took()} s`);
}

// Every suggestion gets its lowest price and a photo now, so the list is there while someone types. One with nothing for sale goes.
const ix = openPacked(DIR);
const known = ix.facts.phrases as Facts["phrases"];
const seen = new Set<string>();
const phrases = known.flatMap(([text, weight]): Phrase[] => {
  const { price, image, found } = glance(ix, text);
  // "Anker", "Anker 322" and "Anker 322 USB" that all open on one cable are one suggestion.
  const same = `${text.split(" ")[0].toLowerCase()} ${price} ${image}`;
  if (!found || (weight < 1500 && (price === null || seen.has(same)))) return [];
  seen.add(same);
  return [[text, weight, price, image]];
});
addFacts(DIR, { phrases });
console.log(`${phrases.length.toLocaleString("en-US")} of ${known.length.toLocaleString("en-US")} suggestions priced after ${took()} s`);
