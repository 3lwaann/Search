// What the search box offers while someone types. The list is made with the index, from common searches and from
// words that several shops in Bahrain use, so it never offers the odd title of one shop abroad.

import { POPULAR } from "../popular";
import { STORE } from "../stores";
import { normalize, slip, sound, words } from "../text";
import type { Row } from "../types";

/** The words, how common they are, and the lowest price with its photo */
export type Phrase = [text: string, weight: number, price?: number | null, image?: string | null];

const ARABIC = /[\u0600-\u06ff]/;
/** A name does not end with these. */
export const LOOSE = new Set("with for and in of the a an to by from on at or no new pack set pcs pieces piece size color colour black white blue red green grey gray pink gold silver brown beige purple orange yellow navy cream multicolor assorted original genuine small medium large big s m l xl x mini kids men women mens womens unisex 1 2 3 4 5 6 one two free best high low top super extra plus pour eau de".split(" "));

/** Names that at least three shops in Bahrain start their titles with. */
export function phrases(rows: Row[], limit = 1100): Phrase[] {
  const found = new Map<string, { n: number; stores: Set<string> }>();
  const anywhere = new Map<string, number>();
  for (const r of rows) {
    if (r.p === null || r.k === 0 || r.x === 1 || STORE.get(r.s)?.region !== "bahrain") continue;
    const all = words(r.t);
    for (const w of new Set(all)) anywhere.set(w, (anywhere.get(w) ?? 0) + 1);
    const title = all.slice(0, 5);
    for (const from of [0, 1]) {
      for (let len = from ? 2 : 1; len <= 4 && from + len <= title.length; len++) {
        const last = title[from + len - 1];
        if (LOOSE.has(last) || LOOSE.has(title[from]) || last.length < 2 || (/^[a-z]{2}$/.test(last) && !/^(tv|pc|ac|id|ps)$/.test(last))) continue;
        const part = title.slice(from, from + len);
        if (part.some((w) => ARABIC.test(w) || w === "fr") || /^\d/.test(part[0])) continue;
        const text = part.join(" ");
        const f = found.get(text);
        if (!f) found.set(text, { n: 1, stores: new Set([r.s]) });
        else {
          f.n++;
          f.stores.add(r.s);
        }
      }
    }
  }
  // "Casio" opens the name of nearly everything it makes. "Soft" and "perfect" can stand anywhere.
  const isBrand = (w: string) => found.get(w)!.n / anywhere.get(w)! > 0.6;
  const plain = (t: string) => normalize(t).split(" ").filter((w) => w !== "apple").map((w) => w.replace(/s$/, "")).join("");
  const common = new Set(POPULAR.map(([en]) => plain(en)));
  // "Gucci Guilty Pour" is "Gucci Guilty Pour Homme" cut short.
  const cut = new Set<string>();
  for (const [t, f] of found) {
    const at = t.lastIndexOf(" ");
    const short = t.slice(0, at);
    if (at > 0 && short.includes(" ") && f.stores.size >= 3 && f.n >= 4 && f.n > 0.6 * (found.get(short)?.n ?? Infinity)) cut.add(short);
  }
  const perName = new Map<string, number>();
  const mined = [...found]
    .filter(([t, f]) => !cut.has(t) && f.stores.size >= (t.includes(" ") ? 3 : 5) && f.n >= (t.includes(" ") ? 4 : 15) && !common.has(plain(t)) && (t.includes(" ") || isBrand(t)))
    .map(([t, f]): [string, number] => [t, Math.round(f.stores.size * 10 + Math.log2(f.n) * 4)])
    .sort((a, b) => b[1] - a[1])
    // Not forty kinds of one phone.
    .filter(([t]) => {
      const first = t.split(" ")[0];
      perName.set(first, (perName.get(first) ?? 0) + 1);
      return perName.get(first)! <= 24;
    })
    .slice(0, limit);
  return [...POPULAR.flatMap(([en, ar], i): Phrase[] => [[en, 2000 - i], ...(ar === en ? [] : [[ar, 2000 - i] as Phrase])]), ...mined];
}

/** One spelling for the same letters: "PlayStation5" and "playstation 5", "آيفون" and "ايفون". */
const simple = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/([a-z\u0600-\u06ff])(\d)/g, "$1 $2").replace(/(\d)([a-z\u0600-\u06ff])/g, "$1 $2");
const split = (s: string) => simple(s).split(/[^a-z0-9\u0600-\u06ff]+/).filter(Boolean);
const key = (s: string) => split(s).join("");

interface Ready { phrase: Phrase; words: string[]; joined: string }
const ready = new WeakMap<Phrase[], Ready[]>();

function match(list: Ready[], typed: string[]): Phrase[] {
  const joined = typed.join("");
  const out: { p: Phrase; rank: number }[] = [];
  for (const { phrase, words, joined: whole } of list) {
    let rank = whole.startsWith(joined) ? 2 : 0;
    if (!rank) {
      const left = [...words];
      rank = typed.every((t) => {
        const at = left.findIndex((w) => w.startsWith(t));
        if (at >= 0) left.splice(at, 1);
        return at >= 0;
      }) ? 1 : 0;
    }
    if (rank) out.push({ p: phrase, rank });
  }
  return out.sort((a, b) => b.rank - a.rank || b.p[1] - a.p[1]).map((x) => x.p);
}

/** The phrases that go on from what was typed. A typing mistake is looked through when nothing else fits. */
export function complete(all: Phrase[], q: string, limit: number): Phrase[] {
  let list = ready.get(all);
  if (!list) ready.set(all, (list = all.map((phrase) => ({ phrase, words: split(phrase[0]), joined: key(phrase[0]) }))));
  const typed = split(q);
  if (!typed.length) return [];
  const exact = match(list, typed);
  if (exact.length) return exact.slice(0, limit);
  const known = new Map<string, number>();
  for (const { words, phrase } of list) for (const w of words) known.set(w, Math.max(known.get(w) ?? 0, phrase[1]));
  const fixed = typed.map((t) => {
    if (t.length < 4 || /\d/.test(t)) return t;
    let best = t;
    let top = 0;
    for (const [w, weight] of known) {
      if (w.startsWith(t)) return t;
      if (w.length < t.length - 1) continue;
      const said = sound(t);
      const near = Math.max(slip(t, w.slice(0, t.length)), slip(t, w.slice(0, t.length + 1)), slip(t, w.slice(0, t.length - 1)), said.length > 2 && sound(w).startsWith(said) ? 1 : 0);
      if (near >= 0.4 && near * weight > top) [best, top] = [w, near * weight];
    }
    return best;
  });
  return match(list, fixed).slice(0, limit);
}
