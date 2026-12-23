/** One item in the catalogue. Keys are short because the file holds many thousands of rows. */
export interface Row {
  /** Store id, see stores.ts */
  s: string;
  /** Product page */
  u: string;
  /** Title */
  t: string;
  /** Price in the store's own currency. Null means it has not been read yet. */
  p: number | null;
  /** Currency code when it is not BHD */
  cur?: string;
  /** Price before the discount, when the store shows one */
  o?: number;
  /** Photo */
  i?: string;
  /** Category words */
  c?: string;
  /** 0 means out of stock */
  k?: 0 | 1;
  /** 1 means used, refurbished or pre-owned */
  x?: 1;
  /** When the price was read, in Unix minutes */
  at?: number;
  /** The day a car ad was put online, counted from 1970 */
  b?: number;
  /** Barcode number */
  g?: string;
  /** Earlier prices: [day the price was last seen, price]. Days are counted from 1970. */
  h?: [number, number][];
  /** 1 means the store deleted this page. Kept for the crawler only, so it does not open it again every night. */
  d?: 1;
}

export type Region = "bahrain" | "gulf" | "world";
export type Tier = "match" | "related";

export interface Hit {
  id: string;
  store: string;
  /** The store's name */
  shop: string;
  title: string;
  url: string;
  image: string | null;
  /** Price in BHD, null while unknown */
  price: number | null;
  was: number | null;
  /** The store's own price when it is not in BHD */
  original: { amount: number; currency: string } | null;
  /** Delivery to Bahrain in BHD, when the store tells us */
  delivery?: number | null;
  region: Region;
  /** Two letters, for a store outside Bahrain when it is known */
  country?: string;
  used: boolean;
  /** The month a car ad was put online: "2024-12" */
  posted?: string;
  /** The ad is over a year old, so the car is most likely sold */
  old?: true;
  inStock: boolean;
  /** The price before the last change we saw, and the last day we saw it */
  before: { price: number; day: string } | null;
  /** ISO time of the price check */
  checkedAt: string | null;
  tier: Tier;
  /** Why an item was moved out of the main list */
  reason?: "part" | "accessory" | "other-model" | "other-brand" | "low-price" | "department" | "kids";
  /** Other colours of the same product at the same store and price */
  more?: number;
}
