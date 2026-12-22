// Finds product names in text read from a photo.

import { normalize } from "./text";

/** Lines that could be a product name: enough letters, not a price, an address or legal text. */
export function candidateLines(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/[|_~*•©®™]+/g, " ").replace(/\s+/g, " ").trim();
    const n = normalize(line);
    const letters = n.replace(/[^a-z\u0600-\u06ff]/g, "").length;
    if (letters < 3 || n.length > 90 || seen.has(n)) continue;
    if (/\b(www|http|tel|phone no|vat|invoice|cashier|total|thank|terms|warranty|made in|serial|imei)\b/.test(n)) continue;
    seen.add(n);
    out.push(line);
  }
  return out.slice(0, 40);
}
