import { describe, expect, it } from "vitest";
import { isUsed, tooLow } from "../match";

describe("used things", () => {
  it("knows old used phones are cheap", () => {
    const prices = [56, 62, 150, 300, 310, 320, 400];
    expect(tooLow(["iphone"], prices, true)).toBeLessThan(56);
    expect(tooLow(["iphone", "17"], prices, true)).toBeGreaterThan(62);
  });

  it.each(["Microsoft Xbox Series S (preowned)", "Galaxy S22 - Refurbished Condition", "(USED-A) Asus RTX 2060", "Dell Latitude 7490 Used", "iPhone 12 (Renewed)", "MacBook Air 2017 - Renewed", "جهاز بلايستيشن 5 مجدد"])("%s is used", (t) => expect(isUsed(t)).toBe(true));
  it.each(["Styling Cream, Can be Used on All Hair Types", "Retinol For Smooth And Renewed Skin 15ml", "Dreame Used Water Tank", "Activities for the renewed Maths Framework", "Tire Inflator, Emergency Tool Used for Cars", "مجدد بلاستيك السيارات الخارجي NEOTRIM", "زمن مستعمل"])("%s is new", (t) => expect(isUsed(t)).toBe(false));
});
