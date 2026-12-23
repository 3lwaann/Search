import { describe, expect, it } from "vitest";
import { extractPage } from "../extract";
import { OWN_SHOPS } from "../shops";

describe("extractPage", () => {
  it("trusts Matalan's own stock over what it tells search engines", () => {
    const html = String.raw`<meta property="og:title" content="Buy Pink Sunglasses Online in Bahrain from Matalan"/>
      <script>x("{\"productDetails\":{\"stock_status\":\"OUT_OF_STOCK\",\"final_price\":{\"currency\":\"BHD\",\"value\":2.5},\"regular_price\":{\"currency\":\"BHD\",\"value\":3.5}}}")</script>
      <script type="application/ld+json">{"@type":"Product","name":"Pink Sunglasses","offers":{"price":"3.50","priceCurrency":"BHD","availability":"https://schema.org/InStock"}}</script>`;
    expect(extractPage(html)).toMatchObject({ title: "Pink Sunglasses", price: 2.5, was: 3.5, inStock: false });
  });

  it("reads an Al Dana Cars ad", () => {
    const html = `<h1 class="b-title-page">Mazda CX 9 Model 2023</h1><div class="b-goods-f-price__main bg-primary">7,800 BHD</div>`;
    expect(extractPage(html)).toMatchObject({ title: "Mazda CX 9 Model 2023", price: 7800, currency: "BHD" });
  });

  it("uses the price in the ad when the price box holds the mileage", () => {
    const html = `<p>Used kilometer: 113,000</p><p>Price : 4600/- BHD</p><script type="application/ld+json">{"@type":"Car","name":"Pajero","offers":{"price":"113000","priceCurrency":"BHD"}}</script>`;
    expect(extractPage(html).price).toBe(4600);
  });
});

describe("shops with their own system", () => {
  const product = (id: string) => OWN_SHOPS.find((x) => x[0] === id)![4];
  it("tells products from other pages", () => {
    expect(product("jarir").test("https://www.jarir.com/bh-en/top-glo-party-goods-632072.html")).toBe(true);
    expect(product("jarir").test("https://www.jarir.com/bh-en/laptops.html")).toBe(false);
    expect(product("americanrosebh").test("https://www.americanrosebh.com/product/hair-care/neo-hair-lotion/?lang=en")).toBe(true);
    expect(product("americanrosebh").test("https://www.americanrosebh.com/product/hair-care/neo-hair-lotion/?lang=ar")).toBe(false);
    expect(product("mamasandpapas").test("https://en.mamasandpapas.com.bh/pink-3d-flower-tutu-217449969.html")).toBe(true);
    expect(product("mamasandpapas").test("https://en.mamasandpapas.com.bh/box-product-219429075.html")).toBe(false);
    expect(product("bellaextension").test("https://bellaextension.com/product/russian-tape/wmc-currency-BHD/")).toBe(false);
  });
  it("reads the page lists of one country only", () => {
    const lists = OWN_SHOPS.find((x) => x[0] === "gccgamers")![5]!;
    expect(lists.test("https://gccgamers.com/bh/sitemap/products.xml?page=3")).toBe(true);
    expect(lists.test("https://gccgamers.com/ae/sitemap/products.xml?page=3")).toBe(false);
  });
});
