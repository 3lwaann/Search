// Pulls the name, price, photo and stock out of a store's product page.

export interface PageData {
  title?: string;
  price: number | null;
  was?: number;
  currency?: string;
  image?: string;
  inStock: boolean;
  used?: boolean;
  /** Barcode number, when the page has one */
  gtin?: string;
  /** The page is an ad for renting, not for buying. */
  rental?: boolean;
}

/** Checks the last digit of a barcode, which is worked out from the others. */
export function isBarcode(s: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(s)) return false;
  const digits = [...s].reverse().map(Number);
  const sum = digits.slice(1).reduce((n, d, i) => n + d * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === digits[0];
}

/** Shops write the barcode under many names. Some use it as their own stock number. */
function barcode(node: Json): string | undefined {
  for (const key of ["gtin13", "gtin", "gtin12", "gtin14", "gtin8", "sku"]) {
    const v = String(node[key] ?? "").trim();
    if (isBarcode(v) && (key !== "sku" || v.length === 12 || v.length === 13)) return v.replace(/^0+(?=\d{12}$)/, "");
  }
  return undefined;
}

const RENTAL = /\bfor rent\b/i;

type Json = Record<string, unknown>;

const PRODUCT = /^(Product|ProductGroup|Car|Vehicle|IndividualProduct)$/;

function* walk(node: unknown): Generator<Json> {
  if (Array.isArray(node)) for (const n of node) yield* walk(n);
  else if (node && typeof node === "object") {
    const o = node as Json;
    const type = ([] as unknown[]).concat(o["@type"] ?? []);
    if (type.some((t) => typeof t === "string" && PRODUCT.test(t))) yield o;
    if (o["@graph"]) yield* walk(o["@graph"]);
  }
}

export function parseAmount(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
  if (typeof v !== "string") return null;
  const n = Number(v.replace(/,/g, "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function decode(s: string): string {
  return s
    // Some shops forget the ";".
    .replace(/&(amp|nbsp|quot)(?=\s|$)/g, "&$1;")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function meta(html: string, name: string): string | undefined {
  const tag = new RegExp(`<meta[^>]*(?:property|name)=["']${name}["'][^>]*>`, "i").exec(html)?.[0];
  const content = tag && /content=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
  return content ? decode(content[1] ?? content[2] ?? "") || undefined : undefined;
}

/** The big heading of a page */
const heading = (html: string) => decode(/<h1[^>]*>([\s\S]{1,600}?)<\/h1>/i.exec(html)?.[1].replace(/<[^>]+>/g, " ") ?? "") || undefined;

function firstImage(v: unknown): string | undefined {
  if (Array.isArray(v)) return firstImage(v[0]);
  if (typeof v === "string") return v;
  if (v && typeof v === "object") return firstImage((v as Json).url ?? (v as Json).contentUrl);
  return undefined;
}

interface Offer {
  price: number;
  currency?: string;
  inStock: boolean;
  used: boolean;
}

function offersOf(node: Json): Offer[] {
  const out: Offer[] = [];
  const add = (o: unknown) => {
    if (Array.isArray(o)) return o.forEach(add);
    if (!o || typeof o !== "object") return;
    const f = o as Json;
    const spec = ([] as unknown[]).concat(f.priceSpecification ?? [])[0] as Json | undefined;
    const price = parseAmount(f.price ?? f.lowPrice ?? spec?.price);
    if (price === null) return add(f.offers);
    const currency = f.priceCurrency ?? spec?.priceCurrency;
    out.push({
      price,
      currency: typeof currency === "string" ? currency.toUpperCase() : undefined,
      inStock: !/OutOfStock|SoldOut|Discontinued/i.test(String(f.availability ?? "")),
      used: /Used|Refurbished/i.test(String(f.itemCondition ?? "")),
    });
  };
  add(node.offers);
  if (!out.length && Array.isArray(node.hasVariant)) for (const v of node.hasVariant as Json[]) add(v.offers);
  return out;
}

/**
 * A piece cut from a page keeps the whole page in memory, which adds up to gigabytes over a long crawl.
 * The JSON round trip makes copies that stand on their own.
 */
export const extractPage = (html: string): PageData => JSON.parse(JSON.stringify(withTyreSize(readPage(html), html)));

const TYRE_SIZE = /\b(?:P|LT)?\d\d5\s?\/\s?[2-8][05]\s?-?\s?Z?R?\s?-?\s?(?:1[2-9]|2[0-4])\b/gi;

/** Some tyre shops leave the size out of the name. It is added when the page speaks of one size only. */
function withTyreSize(page: PageData, html: string): PageData {
  if (!page.title || !/\bt[iy]res?\b/i.test(page.title) || page.title.match(TYRE_SIZE)) return page;
  const text = decode(html.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>|<[^>]+>/gi, " ").replaceAll("\\/", "/"));
  const sizes = new Set((text.match(TYRE_SIZE) ?? []).map((x) => x.toUpperCase().replace(/^(?:P|LT)/, "").replace(/[\s-]|Z/g, "").replace(/R?(\d\d)$/, "R$1")));
  return sizes.size === 1 ? { ...page, title: `${page.title}, ${[...sizes][0]}` } : page;
}

function readPage(html: string): PageData {
  // Car ads that write the price in the seller's text: "Price : 5950 BD", "Price : 4600/- BHD".
  const written = parseAmount(/\bPrice\s*:?\s*(?:<[^>]+>\s*)*(?:BHD|BD)?\s*([\d,]+(?:\.\d+)?)\s*(?:\/-)?\s*(?:BHD|BD)\b/i.exec(html)?.[1]);
  // Matalan keeps the product in the page's own data, where every quote is escaped. This comes first, because
  // the data it gives to search engines says "in stock" even when the buy button is off.
  const own = html.includes("productDetails") ? html.replaceAll("\\", "").split('"productDetails":')[1] ?? "" : "";
  const money = (name: string) => parseAmount(new RegExp(`"${name}":\\{[^}]*"currency":"BHD","value":([\\d.]+)`).exec(own)?.[1]);
  const final = money("final_price");
  if (final !== null) {
    const was = money("regular_price");
    return {
      title: meta(html, "og:title")?.replace(/^Buy\s+/i, "").replace(/\s+Online in Bahrain.*$/i, ""),
      price: final,
      was: was && was > final ? was : undefined,
      currency: "BHD",
      image: meta(html, "og:image"),
      inStock: !/"stock_status":"OUT_OF_STOCK"/.test(own),
    };
  }
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      // Some stores leave raw line breaks inside strings.
      data = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, " "));
    } catch {
      continue;
    }
    for (const node of walk(data)) {
      const offers = offersOf(node);
      if (!offers.length) continue;
      const pool = offers.some((o) => o.inStock) ? offers.filter((o) => o.inStock) : offers;
      const best = pool.reduce((a, b) => (b.price < a.price ? b : a));
      return {
        title: (typeof node.name === "string" && decode(node.name)) || meta(html, "og:title") || heading(html),
        // Some dealers type the mileage into the price box. Then the price in their own text is the right one.
        price: written && written > 500 && best.price > written * 5 ? written : best.price,
        currency: best.currency,
        image: firstImage(node.image) ?? meta(html, "og:image"),
        inStock: best.inStock,
        used: best.used || undefined,
        gtin: barcode(node),
        rental: RENTAL.test(meta(html, "og:title") ?? "") || undefined,
      };
    }
  }
  // Al Dana Cars
  const dana = /b-goods-f-price__main[^>]*>\s*([\d,]+)\s*BHD/.exec(html);
  if (dana) {
    const name = /<h1[^>]*>([^<]+)<\/h1>/.exec(html);
    return { title: name ? decode(name[1]) : undefined, price: parseAmount(dana[1]), currency: "BHD", image: /<img class="img-scale" src="([^"]+)"/.exec(html)?.[1], inStock: true };
  }
  // GCC Auto Trader shows the price in its own block. With a discount there are two, and the lower one counts.
  const block = html.split('class="single-car-prices"')[1]?.slice(0, 700).split("</span>").slice(0, 4).join(" ");
  const shown = [...(block ?? "").matchAll(/BHD\s*([\d,]+)/g)].map((m) => parseAmount(m[1])!).filter(Boolean);
  const title = meta(html, "og:title") ?? heading(html);
  const metaPrice = parseAmount(meta(html, "product:price:amount") ?? meta(html, "og:price:amount"));
  // Older shops mark the price inside the page: <meta itemprop="price" content="12.5"> or <span itemprop="price">12.5</span>
  const marked = (name: string) => {
    const tag = new RegExp(`<\\w+[^>]*\\bitemprop=["']${name}["'][^>]*>([^<]*)`, "i").exec(html);
    return tag ? (/\bcontent=["']([^"']*)["']/i.exec(tag[0])?.[1] ?? tag[1]).trim() || undefined : undefined;
  };
  const markedPrice = metaPrice === null ? parseAmount(marked("price") ?? marked("lowPrice")) : null;
  // iHerb keeps the shown price in a small page script.
  const inline = /\bprc:\s*"([A-Z$]*)\s?\$?([\d.,]+)"/.exec(html);
  return {
    title,
    price: metaPrice ?? markedPrice ?? (inline ? parseAmount(inline[2]) : shown.length ? Math.min(...shown) : written),
    rental: RENTAL.test(title ?? "") || undefined,
    currency: metaPrice ? meta(html, "product:price:currency") ?? meta(html, "og:price:currency") : markedPrice ? marked("priceCurrency")?.toUpperCase() : inline?.[1].startsWith("$") ? "USD" : undefined,
    image: meta(html, "og:image"),
    inStock: !/out[ _-]?of[ _-]?stock/i.test(`${meta(html, "product:availability") ?? ""} ${/itemprop=["']availability["'][^>]*/i.exec(html)?.[0] ?? ""}`),
  };
}

/** Links inside a sitemap file. */
export function sitemapLinks(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/g)].map((m) => m[1].replace(/&amp;/g, "&"));
}

const KEEP_UPPER = /^(tv|led|lcd|usb|gb|tb|hd|uhd|qled|oled|bmw|gmc|hp|lg|jbl|ssd|rgb|btu|ps\d|rtx|gtx|suv|vr|ac|edt|edp|xl|xxl|ii|iii|gt|rs|amg|vip|\d+[a-z]{1,3}|[a-z]{1,3}\d+[a-z]*)$/i;

/** "apple-iphone-17-pro" becomes "Apple Iphone 17 Pro". Used until the page itself has been read. */
export function titleFromSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (KEEP_UPPER.test(w) ? w.toUpperCase() : w === "iphone" ? "iPhone" : w === "ipad" ? "iPad" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}
