// Optional: live eBay results through eBay's own free API. Switched on by EBAY_CLIENT_ID and EBAY_CLIENT_SECRET.
import "server-only";
import { toBhd } from "../money";
import type { Hit } from "../types";
import type { Condition } from "./catalog";

const API = "https://api.ebay.com";
let token: { value: string; until: number } | null = null;

export const ebayOn = () => !!(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET);

async function getToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const res = await fetch(`${API}/identity/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`).toString("base64")}`,
    },
    body: `grant_type=client_credentials&scope=${encodeURIComponent(`${API}/oauth/api_scope`)}`,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`eBay sign-in answered ${res.status}`);
  const t = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 };
  return token.value;
}

export interface EbayItem {
  itemId: string;
  title: string;
  itemWebUrl: string;
  price?: { value: string; currency: string };
  condition?: string;
  image?: { imageUrl: string };
  thumbnailImages?: { imageUrl: string }[];
  shippingOptions?: { shippingCost?: { value: string; currency: string } }[];
}

/** Turns eBay's answer into results. Items in a currency we cannot convert are left out. */
export function ebayHits(items: EbayItem[]): Hit[] {
  return items.flatMap((it) => {
    const amount = Number(it.price?.value);
    const currency = it.price?.currency ?? "";
    const price = amount > 0 ? toBhd(amount, currency) : null;
    if (price === null) return [];
    const ship = it.shippingOptions?.map((s) => s.shippingCost).find((c) => c && Number.isFinite(Number(c.value)));
    return [
      {
        id: `ebay-${it.itemId}`,
        store: "ebay",
        shop: "eBay",
        title: it.title,
        url: it.itemWebUrl,
        image: it.thumbnailImages?.[0]?.imageUrl ?? it.image?.imageUrl ?? null,
        price,
        was: null,
        original: { amount, currency },
        delivery: ship ? toBhd(Number(ship.value), ship.currency) : null,
        region: "world" as const,
        used: /used|pre-owned|refurbished|open box|parts/i.test(it.condition ?? ""),
        inStock: true,
        before: null,
        checkedAt: new Date().toISOString(),
        tier: "match" as const,
      },
    ];
  });
}

/** Fixed-price eBay items that are sent to Bahrain. */
export async function searchEbay(q: string, condition: Condition): Promise<Hit[]> {
  const filter = ["deliveryCountry:BH", "buyingOptions:{FIXED_PRICE}"];
  if (condition !== "all") filter.push(`conditions:{${condition === "used" ? "USED" : "NEW"}}`);
  const params = new URLSearchParams({ q, limit: "40", filter: filter.join(",") });
  const res = await fetch(`${API}/buy/browse/v1/item_summary/search?${params}`, {
    headers: { Authorization: `Bearer ${await getToken()}`, "X-EBAY-C-MARKETPLACE-ID": "EBAY_US", "X-EBAY-C-ENDUSERCTX": "contextualLocation=country%3DBH" },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`eBay search answered ${res.status}`);
  return ebayHits(((await res.json()) as { itemSummaries?: EbayItem[] }).itemSummaries ?? []);
}
