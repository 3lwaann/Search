import { describe, expect, it } from "vitest";
import { extractPage, isBarcode, sitemapLinks, titleFromSlug } from "../extract";
import { allowed, parseRobots } from "../robots";

const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;

describe("extractPage", () => {
  it("reads a product block", () => {
    const p = extractPage(ld({ "@type": "Product", name: "Phone &amp; case", image: ["a.jpg"], offers: { "@type": "Offer", price: "9.990", priceCurrency: "BHD", availability: "https://schema.org/InStock" } }));
    expect(p).toMatchObject({ title: "Phone & case", price: 9.99, currency: "BHD", image: "a.jpg", inStock: true });
  });
  it("takes the cheapest option that is in stock", () => {
    const offer = (price: number, a: string) => ({ offers: { price, priceCurrency: "SAR", availability: `https://schema.org/${a}` } });
    const p = extractPage(ld({ "@graph": [{ "@type": "ProductGroup", name: "X", hasVariant: [offer(10, "OutOfStock"), offer(30, "InStock"), offer(20, "InStock")] }] }));
    expect(p).toMatchObject({ price: 20, currency: "SAR", inStock: true });
  });
  it("ignores offers that belong to an app or a shop, not a product", () => {
    expect(extractPage(ld({ "@type": "MobileApplication", offers: { price: "5", priceCurrency: "BHD" } })).price).toBeNull();
  });
  it("reads iHerb and seller-written prices", () => {
    expect(extractPage(`<meta property="og:title" content="Oat Bran | iHerb"/> prc: "$7.48",`)).toMatchObject({ price: 7.48, currency: "USD" });
    expect(extractPage("<p>Price : 5,950 BD (Negotiable)</p>").price).toBe(5950);
  });
  it("uses the discounted price on GCC Auto Trader, not a similar car's price", () => {
    const html = `<div class="single-car-prices"><span class="h3"> BHD3,799 </span><span class="h4">BHD3,500</span></div>${" ".repeat(900)}<span>BHD900</span>`;
    expect(extractPage(html).price).toBe(3500);
  });
  it("reads prices marked inside the page", () => {
    const head = `<meta property="og:title" content="Fluval tank"><meta property="og:image" content="t.jpg">`;
    expect(extractPage(`${head}<meta itemprop="priceCurrency" content="BHD"><meta itemprop="price" content="97.65"><link itemprop="availability" href="https://schema.org/OutOfStock">`)).toMatchObject({ title: "Fluval tank", price: 97.65, currency: "BHD", inStock: false });
    expect(extractPage(`${head}<span class="p" itemprop="price">1,250.500</span>`)).toMatchObject({ price: 1250.5, inStock: true });
  });
  it("marks rentals", () => {
    expect(extractPage(`<meta property="og:title" content="2018 Subaru XV for Rent in Bahrain">`).rental).toBe(true);
  });
});

describe("sitemaps", () => {
  it("reads links and makes titles", () => {
    expect(sitemapLinks("<loc>https://a.b/x?a=1&amp;b=2</loc><loc><![CDATA[https://a.b/y]]></loc>")).toEqual(["https://a.b/x?a=1&b=2", "https://a.b/y"]);
    expect(titleFromSlug("apple-iphone-17-pro-256-gb")).toBe("Apple iPhone 17 Pro 256 GB");
  });
});

describe("robots", () => {
  const txt = "User-agent: *\nDisallow: /search\nDisallow: /*?*\nAllow: /search/ok\n\nUser-agent: BadBot\nUser-agent: SadafBot\nDisallow: /private$\nCrawl-delay: 10";
  it("follows the general rules, and the longest rule wins", () => {
    const r = parseRobots(txt, "OtherBot/1.0");
    expect(allowed(r, "https://x.y/search?q=1")).toBe(false);
    expect(allowed(r, "https://x.y/search/ok")).toBe(true);
    expect(allowed(r, "https://x.y/p/1?a=b")).toBe(false);
    expect(allowed(r, "https://x.y/p/1")).toBe(true);
  });
  it("prefers rules written for this bot", () => {
    const r = parseRobots(txt, "SadafBot/0.1");
    expect(allowed(r, "https://x.y/search")).toBe(true);
    expect(allowed(r, "https://x.y/private")).toBe(false);
    expect(r.delaySeconds).toBe(10);
  });
});

describe("page lists", () => {
  it("reads their addresses from robots.txt", () => {
    expect(parseRobots("User-agent: *\nDisallow: /cart\nSitemap: https://a.bh/sitemap.xml\nsitemap: https://a.bh/products.xml", "SadafBot").sitemaps).toEqual(["https://a.bh/sitemap.xml", "https://a.bh/products.xml"]);
  });
});

describe("barcodes", () => {
  it("accepts only numbers with the right check digit", () => {
    expect(isBarcode("4013670506150")).toBe(true);
    expect(isBarcode("4013670506151")).toBe(false);
    expect(isBarcode("100341379")).toBe(false);
  });

  it("reads one from a product page", () => {
    const html = `<script type="application/ld+json">{"@type":"Product","name":"Perfume","gtin13":"4013670506150","offers":{"price":"12.6","priceCurrency":"BHD"}}</script>`;
    expect(extractPage(html).gtin).toBe("4013670506150");
  });
});

describe("tyres", () => {
  const page = (body: string) => `<html><head><script type="application/ld+json">{"@type":"Product","name":"Goodride Solmax Car Tyre","offers":{"price":"20","priceCurrency":"BHD"}}</script></head><body>${body}</body></html>`;
  it("adds the size that the page names", () => expect(extractPage(page("<td>205/55 R16</td><p>Size 205/55ZR16 91V</p>")).title).toBe("Goodride Solmax Car Tyre, 205/55R16"));
  it("leaves the name alone when there are several sizes, or none", () => {
    expect(extractPage(page("205/55 R16, 225/45 R17")).title).toBe("Goodride Solmax Car Tyre");
    expect(extractPage(page("")).title).toBe("Goodride Solmax Car Tyre");
  });
});
