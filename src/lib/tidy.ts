// Cleans what shops publish: broken letters, shop names glued to titles, and entries that are not things to buy.

import { decode } from "./extract";
import type { Row } from "./types";

const CP1252 = new TextDecoder("windows-1252");
const BYTE = new Map(Array.from({ length: 256 }, (_, i) => [CP1252.decode(Uint8Array.of(i)), i]));

/** "Bathâ€“Towel" was saved with the wrong alphabet. Reading it back the right way gives "Bath–Towel". */
function unscramble(s: string): string {
  if (!/[ÂÃâ][\u0080-\u00bf\u2010-\u203a\u20ac\u2122\u0152-\u017e\u02c6\u02dc]/.test(s)) return s;
  return s.replace(/[ÂÃâ][^\x00-\x7f]{1,2}/g, (bad) => {
    for (let n = bad.length; n > 1; n--) {
      const bytes = [...bad.slice(0, n)].map((c) => BYTE.get(c) ?? 0);
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes)) + bad.slice(n);
      } catch {
        // Not this many letters.
      }
    }
    return bad;
  }).replace(/Â(?=\s|$)/g, "");
}

export function tidyTitle(title: string): string {
  return unscramble(decode(title))
    .replace(/<\/?(?:b|strong|i|em|br|span|p|div|font|sup|sub|u)\b[^<>]{0,60}>/gi, " ")
    .replace(/\s*[|–-]\s*(?:Games? ?r?s? Points?(?: Bahrain)?|GPC|Bahrain|Nermeen Jewelry)(?=,|$)/gi, "")
    .replace(/^(?:Product Name:|#{2,})\s*/i, "")
    .replace(/^Buy (.+?) Online in Bahrain\b.*$/i, "$1")
    .replace(/\s+(?:for sale )?(?:online )?in Bahrain(?=\s*[|,–-]|$)/gi, "")
    .replace(/\s*\(Copy\)|^Copy of (?=[A-Z])/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The title of a store page without the name of the store behind it. */
export const pageTitle = (title: string) => tidyTitle(title.replace(/\s*\|\s*(?:iHerb|Mumzworld)$/, "").replace(/ for Sale in Bahrain.*$/i, "")).slice(0, 220);

const GLUED: [RegExp, string][] = [[/\bRangeRover\b/gi, "Range Rover"], [/\bLandCruiser\b/gi, "Land Cruiser"], [/\bSantaFe\b/gi, "Santa Fe"], [/\bSuperSafari\b/gi, "Super Safari"]];

/** Car sites join maker, model and version, so "Mazda Mazda 3" and "Santa Fe SantaFe SEL" say one thing twice. */
export function carName(title: string): string {
  return GLUED.reduce((t, [re, to]) => t.replace(re, to), title).replace(/(?<=^| )(\S+(?: \S+)?)(?: \1)+(?= |$)/gi, (all, one: string) => (/^\d+$/.test(one) ? all : one));
}

const TYRES: [RegExp, string][] = [
  [/^bf[-_ ]?goodrich/i, "BFGoodrich"],
  ...["Michelin", "Goodride", "Davanti", "Zeetex", "Otani", "Maxxis", "Trazano", "Blackarrow", "Ceat", "Envoy", "Zextour", "Arisun"].map((name): [RegExp, string] => [new RegExp(`^${name}\\b|^${name}_`, "i"), name]),
];
const BATTERIES: [RegExp, string][] = [[/^varta/i, "Varta"], [/^sfsonic/i, "SFsonic"], [/^dynex/i, "Dynex"]];

/** Motolines calls a tyre "Pilot Sport 4S" and nothing more. The name of its picture says who made it. */
function partName(title: string, image = ""): string {
  const file = image.replace(/^.*\//, "").replace(/^\d{4}_\d\d_/, "");
  const made = (name: string) => (title.toLowerCase().includes(name.toLowerCase()) ? title : `${name} ${title}`);
  const tyre = TYRES.find(([re]) => re.test(file) || re.test(title))?.[1];
  const battery = BATTERIES.find(([re]) => re.test(file) || re.test(title))?.[1];
  if (/\b\d+ ?ah\b/i.test(title) || battery) return `${battery ? made(battery) : title} Car Battery`.replace(/(battery) car battery$/i, "$1");
  if (!tyre || /\b(?:pump|filter|oil|wiper|tyre|tire|tube|valve)\b/i.test(title)) return title;
  return `${made(tyre)} Car Tyre`;
}

/** eyewa lists hundreds of frames at exactly 1 BHD. That looks like a stand-in, so no price is shown for them. */
const hollowPrice = (row: Row) => row.s === "eyewa" && row.p === 1;

/** An old price over four times the new one was never asked. */
const REAL_WAS = 4;

/** Tests, payments, delivery, rentals and fakes that some shops keep between their products. */
const NOT_FOR_SALE = [
  /^test(?:ing)?(?: (?:products?|items?|payments?|orders?|vendor|mobile application|do not buy))*(?: ?\d+)?$/i,
  /^(?:dummy|sample|temp) (?:temp )?(?:product|item)|^product \d+$|^test - inventory|^تجربة(?: الالوان| الألوان| منتج)?$/i,
  /^(?:fast|apple|google|benefit) ?pay$|^invoice\b.*(?:\d{3}|payment)|\bpayment(?: link)?$|^(?:custom|remaining|extra) (?:amount|payment)|^رسوم /i,
  /^(?:express |home |same day )?(?:delivery|shipping)(?: (?:fee|charge|protection|cost)s?)?$|\bdelivery (?:fee|charge)s?$|^توصيل(?:,|$)/i,
  /^(?:(?:e|digital|online|virtual|store)[- ]?)?gift ?(?:cards?|vouchers?)(?: ?[-–,:] ?.*)?$|\b(?:package|order|parcel|shipping) (?:protection|insurance)\b|^(?:donation|tip|deposit)s?$|^بطاقة هدية/i,
  /\bservice package$|\brepair fees?\b|^installation\b|\binstallation (?:service|fee)s?$/i,
  /\((?:daily|weekly|monthly)\)$|\brental\b|للإيجار|للايجار/i,
  /\bm[a@]ster[- ]copy\b|\bfirst copy\b|\bcopy (?:airpods|apple|samsung)\b|(?:^|[\s|(])كوبي(?:$|[\s|)0-9])/i,
];

/** The row with a clean title, or null when it is not something people can buy. */
export function tidy(row: Row): Row | null {
  if (row.d) return row;
  if (hollowPrice(row)) row = { ...row, p: null };
  // Its page says riyals, but 48 diapers for 4.9 are dinars. Mumzworld asks 5.9 for the same pack.
  if (row.s === "aiwibi" && row.cur) row = { ...row, cur: undefined };
  const t = row.c === "car" ? carName(tidyTitle(row.t)) : row.s === "motolines" ? partName(tidyTitle(row.t), row.i) : tidyTitle(row.t);
  if (!t || NOT_FOR_SALE.some((re) => re.test(t))) return null;
  if (!row.o || row.p === null || row.o <= row.p * REAL_WAS) return t === row.t ? row : { ...row, t };
  const clean = { ...row, t };
  delete clean.o;
  return clean;
}
