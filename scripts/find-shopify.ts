// Keeps the addresses that point at Shopify. It only asks the internet's address book, so no shop is bothered.
//   npx tsx scripts/find-shopify.ts bahrain.txt gulf.txt addresses.tsv
//   npx tsx scripts/find-shopify.ts world.txt 3/8 5000 addresses.tsv     (the third of eight parts, at most 5,000 shops)
// Bahrain names are all kept, because WooCommerce shops can be anywhere. Other names are kept only when they are on Shopify.

import { Resolver } from "node:dns/promises";
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const out = args.at(-1)!;
const world = args.length === 4;
const most = world ? Number(args[2]) : Infinity;
const read = (f: string) => readFileSync(f, "utf8").split("\n").filter(Boolean);
const servers = [["1.1.1.1"], ["8.8.8.8"], ["9.9.9.9"], ["1.0.0.1"], ["8.8.4.4"]].map((s) => {
  const r = new Resolver({ timeout: 4000, tries: 2 });
  r.setServers(s);
  return r;
});
const [nth, parts] = world ? args[1].split("/").map(Number) : [1, 1];
// World names carry their place in the ranking, so the best known shops can be picked later.
const queue = world
  ? read(args[0]).flatMap((h, i) => (i % parts === nth - 1 ? [[h, `world ${i + 1}`]] : []))
  : [...read(args[0]).map((h) => [h, "bahrain"]), ...read(args[1]).map((h) => [h, "gulf"])];
const total = queue.length;
let at = 0;
const lines: string[] = [];
let n = 0;

await Promise.all(
  Array.from({ length: 400 }, async () => {
    while (at < total && lines.length < most) {
      const [host, group] = queue[at++];
      const ips = await servers[n++ % servers.length].resolve4(host).catch(() => [] as string[]);
      const shopify = ips.some((ip) => ip.startsWith("23.227.38.") || ip.startsWith("23.227.60."));
      if (shopify || (group === "bahrain" && ips.length)) lines.push(`${host}\t${group}\t${shopify ? "shopify" : ""}`);
      if (n % 20_000 === 0) console.log(`${n} of ${total}, ${lines.length} kept`);
    }
  }),
);
// Mixed up, so that each part of the list gets the same share of every kind.
lines.sort((a, b) => (a.split("").reverse().join("") < b.split("").reverse().join("") ? -1 : 1));
writeFileSync(out, `${lines.join("\n")}\n`);
console.log(`${at} of ${total} names, ${lines.length} kept, ${lines.filter((l) => l.endsWith("shopify")).length} on Shopify`);
