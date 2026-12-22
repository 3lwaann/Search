import { describe, expect, it } from "vitest";
import { extractPage } from "../extract";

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
