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
  it("doubts a price far below what all shops ask", () => {
    const perfume = [3, 60, 61, 63, 70, 72, 75, 80, 84];
    expect(tooLow(["bleu", "chanel"], perfume)).toBeGreaterThan(3);
    // Sofas cost anything.
    expect(tooLow(["sofa"], [20, 60, 90, 150, 300, 420, 700, 900, 1500])).toBe(0);
  });
});
