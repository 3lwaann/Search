// When a car ad was put online. The car sites do not write it on the page, but two things tell:
// the page list of Bahrain Cars, and the date inside the address of an ad's photo.

import type { Row } from "./types";

const DAY = 86_400_000;
/** An ad older than this many days is most likely sold. */
const LONG = 365;

/** Bahrain Cars numbers its ads one after the other and says when each was last changed. No ad can be newer than a change to a later one. Days are counted from 1970. */
export function adDays(xml: string): Map<number, number> {
  const changed = new Map<number, number>();
  for (const [, ad, day] of xml.matchAll(/<loc>[^<]*\/car-details\/(\d+)\/[^<]*<\/loc>\s*<lastmod>(\d{4}-\d\d-\d\d)/g)) {
    const at = Date.parse(day) / DAY;
    changed.set(Number(ad), Math.min(at, changed.get(Number(ad)) ?? at));
  }
  // Three later ads have to agree, so one wrong date cannot make every ad before it look old.
  const least: number[] = [];
  const out = new Map<number, number>();
  for (const ad of [...changed.keys()].sort((a, b) => b - a)) {
    const own = changed.get(ad)!;
    least.push(own);
    least.sort((a, b) => a - b).splice(3);
    out.set(ad, least.length === 3 ? Math.min(own, least[2]) : own);
  }
  return out;
}

/** The day in the address of a photo: "/uploads/2025/09/" is a month, "/images/1640617402…" is a time in seconds. */
function photoDay(url: string): number | null {
  const month = /\/uploads\/(20\d\d)\/(0[1-9]|1[0-2])\//.exec(url);
  // The last day of the month, so an ad never looks older than it is.
  if (month) return Date.UTC(Number(month[1]), Number(month[2]), 0) / DAY;
  const time = /\/(?:images|uploads\/vehicles\/main)\/(1[5-9]\d{8})/.exec(url);
  return time ? Math.floor((Number(time[1]) * 1000) / DAY) : null;
}

/** The day a used car was advertised, or null when nothing tells. */
export function postedDay(row: Pick<Row, "c" | "x" | "i" | "b">): number | null {
  if (row.c !== "car" || row.x !== 1) return null;
  return row.b ?? (row.i ? photoDay(row.i) : null);
}

export function isOld(row: Pick<Row, "c" | "x" | "i" | "b">, now = Date.now()): boolean {
  const day = postedDay(row);
  return day !== null && now / DAY - day > LONG;
}

/** Cheapest first, with ads that are most likely sold behind the others. */
export const cheaper = (a: { price: number | null; old?: true }, b: { price: number | null; old?: true }) => Number(!!a.old) - Number(!!b.old) || a.price! - b.price!;

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
/** "2024-12" becomes "Dec 2024". */
export const monthName = (month: string, lang: "en" | "ar") => `${MONTHS[lang][Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
