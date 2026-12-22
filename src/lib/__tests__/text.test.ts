import { describe, expect, it } from "vitest";
import { normalize, oneTypo, queryWords } from "../text";

describe("normalize", () => {
  it("joins numbers with their unit", () => {
    expect(normalize("iPhone 17 Pro Max 256 GB")).toBe("iphone 17 pro max 256gb");
    expect(normalize('LG 55" OLED')).toBe("lg 55inch oled");
  });
  it("splits a brand stuck to its number, but keeps ps5", () => {
    expect(normalize("iphone17 rtx4090 PS 5 PlayStation 5")).toBe("iphone 17 rtx 4090 ps5 ps5");
  });
  it("reads Arabic searches", () => {
    expect(normalize("ايفون ١٧ برو ماكس")).toBe("iphone 17 pro max");
    expect(normalize("آيفون 17 برو ٢٥٦ جيجابايت")).toBe("iphone 17 pro 256gb");
    expect(normalize("لاند كروزر مستعمل")).toBe("land cruiser used");
  });
  it("keeps decimals together", () => {
    expect(normalize("6.9-inch screen, 1,5 L")).toBe("6.9inch screen 1.5 l");
  });
});

describe("queryWords", () => {
  it("drops filler but never everything", () => {
    expect(queryWords("best price for iphone 17 in bahrain")).toEqual(["iphone", "17"]);
    expect(queryWords("the best")).toEqual(["the", "best"]);
  });
});

describe("oneTypo", () => {
  it("accepts one wrong, missing, extra or swapped letter", () => {
    expect(oneTypo("ophone", "iphone")).toBe(true);
    expect(oneTypo("samsng", "samsung")).toBe(true);
    expect(oneTypo("nikke", "nike")).toBe(true);
    expect(oneTypo("galxay", "galaxy")).toBe(true);
    expect(oneTypo("ophnoe", "iphone")).toBe(false);
    expect(oneTypo("nike", "nike")).toBe(false);
  });
});
