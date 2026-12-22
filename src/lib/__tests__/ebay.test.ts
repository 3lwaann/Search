import { describe, expect, it, vi } from "vitest";
import { ebayHits } from "../server/ebay";

vi.mock("server-only", () => ({}));

describe("ebayHits", () => {
  it("converts dollars and keeps the delivery price", () => {
    const [hit] = ebayHits([{ itemId: "v1|1|0", title: "Apple iPhone 15 128GB", itemWebUrl: "https://www.ebay.com/itm/1", price: { value: "400.00", currency: "USD" }, condition: "Used", shippingOptions: [{ shippingCost: { value: "20.00", currency: "USD" } }] }]);
    expect(hit.price).toBe(150.4);
    expect(hit.delivery).toBe(7.52);
    expect(hit.used).toBe(true);
    expect(hit.region).toBe("world");
  });

  it("skips items with no price or an unknown currency", () => {
    expect(ebayHits([{ itemId: "1", title: "a", itemWebUrl: "u" }, { itemId: "2", title: "b", itemWebUrl: "u", price: { value: "5", currency: "XXX" } }])).toEqual([]);
  });
});
