// Some shops name a product with one word or a code: "ZVT32030", "Nikai", "Miranda". Their own category says what it is.

import { STORE } from "./stores";
import type { Row } from "./types";

/** Categories that say nothing about the thing */
const EMPTY = /^(?:all|new|sale|others?|products?|my store|pre-?order|default|general|uncategorized|home ?page|featured|shop|misc|health|وصل حديثًا|جديد)$/i;
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** eXtra keeps its categories in the address: /white-goods/freezers/chest/smart/p/00191670 is a chest freezer. */
function fromAddress(url: string): string {
  const [group, last] = new URL(url).pathname.split("/").slice(0, -3).slice(-2).map((x) => x.replace(/-/g, " "));
  if (!last) return "";
  return /^others?$/.test(last) ? group : /^(small|large|chest|upright)$/.test(last) ? `${last} ${group}` : last;
}

/** "GHK 342" and "KORS 25-20TLM" are part numbers. "LEGO 42100" is close enough to one. */
const isCode = (t: string) => /\d/.test(t) && t.split(/\s+/).length <= 4 && !/\p{Ll}{3}|[^\p{Script=Latin}\p{P}\p{N}\p{S}\s]|\p{Lu}{5}/u.test(t);

/** The name to show: "ZVT32030, seals and o rings". Names with words in them stay as they are. */
export function label(row: Pick<Row, "s" | "t" | "u" | "c">): string {
  if (!row.t || (/\s/.test(row.t) && !isCode(row.t))) return row.t;
  const shop = plain(STORE.get(row.s)?.name ?? "");
  let kind = row.s === "extra" ? fromAddress(row.u) : (row.c ?? "").trim().replace(/\s+/g, " ");
  // A shop's own name in front of its category: "DEKKANESSA", "socks.bh socks"
  const words = kind.split(" ");
  for (let n = words.length; n > 0; n--) {
    if (plain(words.slice(0, n).join("")) !== shop) continue;
    kind = words.slice(n).join(" ");
    break;
  }
  if (!kind || EMPTY.test(kind) || kind === "car" || plain(kind).includes(plain(row.t))) return row.t;
  if (kind.length > 44) kind = kind.slice(0, 44).replace(/\s+\S*$/, "");
  // Capitals only shout.
  if (kind === kind.toUpperCase() && kind.length > 4) kind = kind.toLowerCase();
  return `${row.t}${/^[\u0600-\u06ff]/.test(kind) ? "،" : ","} ${kind}`;
}
