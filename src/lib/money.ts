/**
 * Bahraini dinars per unit. The dinar and these Gulf currencies are pegged to the US dollar,
 * so fixed rates are accurate enough to rank prices. Kuwait keeps its dinar close to a fixed rate too.
 */
const PER_UNIT: Record<string, number> = {
  BHD: 1,
  USD: 0.376,
  AED: 0.376 / 3.6725,
  SAR: 0.376 / 3.75,
  QAR: 0.376 / 3.64,
  OMR: 0.376 / 0.3845,
  KWD: 0.376 * 3.25,
};

/** These move every day, so the crawler reads them from the European Central Bank and stores them with the prices. */
export const FLOATING = ["EUR", "GBP", "AUD", "CAD", "NZD", "INR", "HKD", "SGD", "JPY", "CHF", "SEK", "DKK", "NOK", "TRY", "MYR", "ZAR", "THB", "KRW", "CNY", "PHP", "IDR", "PLN"];

export type Rates = Record<string, number>;
let known: Rates = {};
/** The bank's list that is in use now */
export const rates = () => known;

/** Turns the bank's list, which is per euro, into dinars per unit. */
export function setRates(perEuro: Rates | undefined): void {
  if (!perEuro?.USD) return;
  known = perEuro;
  const euro = perEuro.USD * PER_UNIT.USD;
  PER_UNIT.EUR = euro;
  for (const c of FLOATING) if (perEuro[c] > 0) PER_UNIT[c] = euro / perEuro[c];
}

export function toBhd(amount: number, currency = "BHD"): number | null {
  const rate = PER_UNIT[currency];
  return rate === undefined ? null : Math.round(amount * rate * 1000) / 1000;
}

/** Bahrain charges 10% VAT on imports (the rate since January 2022). */
export const IMPORT_VAT = 0.1;

export function formatBhd(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}
