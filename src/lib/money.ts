/**
 * Bahraini dinars per unit. The dinar and these Gulf currencies are pegged to the US dollar,
 * so fixed rates are accurate enough to rank prices. Other currencies are not converted.
 */
const PER_UNIT: Record<string, number> = {
  BHD: 1,
  USD: 0.376,
  AED: 0.376 / 3.6725,
  SAR: 0.376 / 3.75,
  QAR: 0.376 / 3.64,
  OMR: 0.376 / 0.3845,
};

export function toBhd(amount: number, currency = "BHD"): number | null {
  const rate = PER_UNIT[currency];
  return rate === undefined ? null : Math.round(amount * rate * 1000) / 1000;
}

/** Bahrain charges 10% VAT on imports (the rate since January 2022). */
export const IMPORT_VAT = 0.1;

export function formatBhd(amount: number): string {
  return amount.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}
