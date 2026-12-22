// Picks good shops out of what the robot found (scripts/find-shops.ts) and writes src/lib/more-shops.json.
//   npx tsx scripts/pick-shops.ts 10000 gulf-shops-found.json world-shops-found.json
// Kept: open Shopify shops that say they deliver to Bahrain, with prices in a currency the site can turn into dinars.
// Left out: fakes, tobacco, alcohol, drugs, weapons, adult shops, services, downloads, and shops in languages other than English and Arabic.

import { readFileSync, writeFileSync } from "node:fs";
import { guessGoods, type Goods } from "../src/lib/goods";
import { FLOATING, toBhd } from "../src/lib/money";
import { SHOPS, type MoreShop } from "../src/lib/shops";
import { STORES } from "../src/lib/stores";

interface Found {
  host: string; group: string; feed: "shopify" | "woo" | "none"; origin?: string; name?: string; title?: string;
  currency?: string; country?: string; n?: number; priced?: number; types?: string[]; sample?: string[];
}
const [most, ...files] = process.argv.slice(2);
const GULF = ["BH", "AE", "SA", "KW", "QA", "OM"];
const MINE = new Set((JSON.parse(readFileSync("src/lib/more-shops.json", "utf8")) as MoreShop[]).map((x) => x[0]));

const BAD = new RegExp([
  "vap(?:e|es|ing|or)\\b", "e-?cig", "e-?liquid", "tobacco", "cigar", "nicotine", "hookah", "shisha", "\\bsnus\\b", "\\bbongs?\\b", "smoke ?shop", "معسل",
  "\\bwines?\\b", "\\bbeers?\\b", "whisk(?:e)?y", "vodka", "tequila", "\\bgin\\b", "\\brum\\b", "liquor", "spirits", "brewery", "winery", "vineyard",
  "\\bcbd\\b", "\\bthc", "cannabis", "\\bhemp", "kratom", "kava\\b", "delta[- ]?[89]", "psilocyb", "mushroom gumm", "weed\\b", "\\bpeptides?\\b", "\\bsarms\\b", "steroid",
  "firearm", "\\bammo\\b", "ammunition", "\\brifle", "pistol", "holster", "\\bglock", "\\bar-?15", "silencer", "body armou?r", "gun parts", "tactical kni",
  "satisfyer", "vibrator", "dildo", "\\bsex\\b", "erotic", "bondage", "fetish", "\\bbdsm\\b", "lovense", "masturbat", "strapon", "adult toys?",
  "replica", "1:1", "m[a@]ster copy", "first copy", "super copy", "mirror quality", "\\baaa\\+", "\\bufa\\b",
  "\\bticket", "real estate", "admission", "\\bmassage\\b", "consultation", "coaching", "\\bcourses?\\b", "webinar", "membership", "donation", "sponsorship", "raffle", "giveaway", "appointment", "installation service",
  "printable", "digital download", "\\bpdf\\b", "\\bpresets?\\b", "sample pack", "\\bmidi\\b", "\\bluts?\\b", "e-?books?\\b", "sewing pattern", "\\bsvg\\b", "license key", "digital key",
  "casino", "tarot reading", "\\bspell\\b", "wholesale only",
].join("|"), "i");
// Words that are common in one other language and rare in English.
const FOREIGN = /(?:^|[\s"'(])(?:avec|pour|dans|homme|femme|noir|blanc|coffret|avec|und|mit|für|der|die|das|schwarz|weiß|damen|herren|zum|voor|met|van|een|het|heren|dames|zwart|para|con|sin|negro|blanco|mujer|hombre|camiseta|bolsa|preto|com|sem|uomo|donna|nero|bianco|della|per|och|för|med|til|og|damer|herrer|sort|ve|için|kadın|erkek|siyah|beyaz|oraz|dla|czarny)(?=[\s,)=]|$)/gi;
const ODD = /[\u0370-\u05ff\u0900-\u1cff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]|[ğışřčěůąęłżźőűøæåãõß]/i;

function why(f: Found, gulf: boolean): string | null {
  if (f.feed !== "shopify" || !f.origin) return "no shop";
  if (!f.sample?.length || (f.priced ?? 0) < 5 || (f.n ?? 0) < (gulf ? 8 : 15)) return "too few products";
  if (f.currency !== "BHD" && toBhd(1, f.currency) === null && !FLOATING.includes(f.currency!)) return "currency";
  const text = [f.name, f.title, ...(f.types ?? []), ...f.sample].join("\n");
  if (BAD.test(text)) return "not wanted";
  if (/^(?:test|my store|dev|demo|staging|b2b|wholesale)\b|\b(?:wholesale|b2b|trade)\b/i.test(f.name ?? "")) return "not a shop for people";
  const words = f.sample.join(" ").split(/\s+/).length;
  if (!gulf && (f.sample.filter((s) => ODD.test(s)).length > 1 || (f.sample.join(" ").match(FOREIGN)?.length ?? 0) / words > 0.05)) return "language";
  const prices = f.sample.map((s) => Number(s.split(" = ").at(-1)));
  if (new Set(prices).size === 1 && f.sample.length > 5 && (prices[0] <= 1 || /^9{3,}/.test(String(prices[0])))) return "made-up prices";
  return null;
}

const bare = (host: string) => host.replace(/^(?:www|shop|store)\./, "");
/** "pillarperformance.ae" from the address, when the shop's own name is missing or odd. */
const fromHost = (host: string) => bare(host).split(".")[0].replace(/[-_]+/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
function nameOf(f: Found): string {
  const name = (f.name ?? "")
    .replace(/\p{Extended_Pictographic}|\ufe0f|\u200d|[®™©]/gu, "")
    .split(/\s*(?:\|+|·|•| [–—-] |: )\s*/)[0]
    .replace(/[\s,.-]+(?:official|online)?\s*(?:web ?site|web ?store|online store|online shop|e-?store|official(?: store| shop)?)$/i, "")
    .replace(/^(?:welcome to|shop)\s+/i, "")
    .replace(/\s+/g, " ").trim();
  return /https?:|\.(?:com|ae)\b.*\s|^[\W_\d]*$|^my store$/i.test(name) || name.length < 2 || name.length > 36 ? fromHost(new URL(f.origin!).hostname) : name;
}

const taken = STORES.filter((s) => !MINE.has(s.id));
const hosts = new Set(taken.map((s) => bare(new URL(s.home).hostname)));
const ids = new Set(taken.map((s) => s.id));
const names = new Set(taken.map((s) => s.name.toLowerCase()));
const seen = new Set<string>();
const picked: MoreShop[] = [];
const reasons = new Map<string, number>();
const count = (r: string) => void reasons.set(r, (reasons.get(r) ?? 0) + 1);

const all = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as Found[]).filter((f) => f.feed !== "none");
const place = (f: Found) => Number(/^world (\d+)/.exec(f.group)?.[1] ?? Infinity);
const near = (f: Found) => { const n = GULF.indexOf(f.country ?? ""); return n < 0 ? 9 : n ? 1 : 0; };
// Bahrain first, then the Gulf, then the world with the best known shops first.
all.sort((a, b) => near(a) - near(b) || place(a) - place(b) || (b.n ?? 0) - (a.n ?? 0));
for (const f of all) {
  if (picked.length >= Number(most)) break;
  const gulf = near(f) < 9;
  const top = f.host.split(".").at(-1)!;
  // The Gulf list was made by looking for words in addresses, which also finds Gulfport and St. Cloud.
  if (!gulf && !f.group.startsWith("world") && !["ae", "sa", "kw", "qa", "om", "bh"].includes(top) && !/abaya|hijab|oud\b|bakhoor|bukhoor|modest|kaftan|jalabiya|thobe|khaleeji/.test(f.host)) { count("only sounds like the Gulf"); continue; }
  const no = why(f, gulf);
  if (no) { count(no); continue; }
  const host = new URL(f.origin!).hostname;
  // One shop with several addresses, such as .bh, .ae and .qa, is listed once.
  const same = `${bare(host).split(".")[0]} ${Math.round(Math.log2(f.n!) * 2)}`;
  if (hosts.has(bare(host)) || seen.has(same)) { count("already in the list"); continue; }
  let name = nameOf(f);
  if (names.has(name.toLowerCase())) name = `${name} ${fromHost(host)}`.slice(0, 48);
  if (names.has(name.toLowerCase())) name = bare(host);
  if (names.has(name.toLowerCase())) { count("already in the list"); continue; }
  const base = bare(host).toLowerCase().replace(/\.[a-z.]+$/, "").replace(/[^a-z0-9]/g, "").slice(0, 24) || "shop";
  let id = base;
  for (let n = 2; ids.has(id); n++) id = `${base}${n}`;
  hosts.add(bare(host)); seen.add(same); names.add(name.toLowerCase()); ids.add(id);
  const goods: Goods = guessGoods([...(f.types ?? []), ...f.sample!.map((s) => s.replace(/ = .*$/, "")), f.name ?? "", f.title ?? "", host]);
  picked.push([id, name, host, goods, f.country && /^[A-Z]{2}$/.test(f.country) ? f.country : "", f.currency!]);
}
writeFileSync("src/lib/more-shops.json", `[\n${picked.map((p) => JSON.stringify(p)).join(",\n")}\n]\n`);
const tally = (k: number) => { const m = new Map<string, number>(); for (const p of picked) m.set(p[k], (m.get(p[k]) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([a, n]) => `${a} ${n}`).join(", "); };
console.log(`${picked.length} shops picked, next to ${SHOPS.length - MINE.size} picked by hand`);
console.log(`Countries: ${tally(4)}\nGoods: ${tally(3)}\nCurrencies: ${tally(5)}`);
console.log(`Left out: ${[...reasons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join(", ")}`);
