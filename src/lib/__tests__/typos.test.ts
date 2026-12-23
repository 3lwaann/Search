import { describe, expect, it } from "vitest";
import { buildIndex, search } from "../server/catalog";
import { judge } from "../match";
import { arabicTypo, normalize, queryWords, slip, sound, twoTypos } from "../text";
import type { Row } from "../types";

const row = (t: string, i: number): Row => ({ s: "extra", u: `https://www.extra.com/${i}`, t, p: 100 + i, k: 1, at: 1 });

describe("typing mistakes", () => {
  it("knows words that sound the same", () => {
    expect(sound("ifone")).toBe(sound("iphone"));
    expect(sound("headfones")).toBe(sound("headphones"));
    expect(sound("vaccum")).toBe(sound("vacuum"));
    expect(sound("dison")).toBe(sound("dyson"));
  });
  it("finds the key next to it likelier than a dropped first letter", () => {
    expect(slip("ophone", "iphone")).toBeGreaterThan(slip("ophone", "phone"));
    expect(slip("samsng", "samsung")).toBe(1);
    expect(slip("protien", "protein")).toBe(1);
    expect(slip("chair", "table")).toBe(0);
  });
  it("allows two mistakes in a long word", () => {
    expect(twoTypos("refridgirator", "refridgerator")).toBe(true);
    expect(twoTypos("refrigarater", "refrigerator")).toBe(true);
    expect(twoTypos("television", "telephone")).toBe(false);
  });
  it("reads Arabic with a letter missing", () => {
    expect(arabicTypo("سامسنج")).toBe("samsung");
    expect(arabicTypo("تلفزون")).toBe("tv");
  });
  it("sees through a mistake that a shop made too", () => {
    const shop = buildIndex([row("SAMSNG Galaxy S25", 0), ...Array.from({ length: 40 }, (_, i) => row(`Samsung Galaxy S25 Case ${i} Blue`, i + 1))]);
    const r = search(shop, "samsng case");
    expect(r.corrected).toBe("samsung case");
    expect(r.hits.length).toBeGreaterThan(20);
  });
  it("leaves a rare name alone when the other word is only similar", () => {
    const shop = buildIndex([row("Toyota Prado 2020", 0), ...Array.from({ length: 40 }, (_, i) => row(`Prada Bag ${i} Blue`, i + 1))]);
    expect(search(shop, "prado").corrected).toBeNull();
  });
  it("reads an unfinished word as the word it starts", () => {
    const shop = buildIndex(Array.from({ length: 20 }, (_, i) => row(`Microwave Oven ${i} Blue`, i)));
    expect(search(shop, "microwav").corrected).toBe("microwave");
  });
});

describe("the name of a maker", () => {
  const match = (q: string, t: string) => judge(queryWords(q), normalize(t).split(" ")).tier === "match";
  it("finds what it makes first", () => {
    expect(match("samsung", "Samsung Galaxy S25 128GB")).toBe(true);
    expect(match("samsung", "Samsung Galaxy S20 Case")).toBe(false);
    expect(match("samsung", "TV Remote Samsung")).toBe(false);
    expect(match("apple", "Green Apple Face Mask")).toBe(false);
    expect(match("apple", "Apple Cider Vinegar")).toBe(false);
    expect(match("apple", "Apple iPad Air 11 inch")).toBe(true);
    expect(match("apple juice", "Awal Apple Juice 125ml")).toBe(true);
    expect(match("honor", "Medal of Honor: Rising Sun")).toBe(false);
  });
});

describe("Arabic phrases", () => {
  it("reads two words that mean one thing", () => {
    expect(normalize("حقيبة ظهر")).toBe("backpack");
    expect(normalize("مكواة بخار عمودية")).toBe("garment steamer");
    expect(normalize("ماكينة القهوة")).toBe("coffee machine");
    expect(normalize("ساعة آبل")).toBe("apple watch");
    expect(normalize("طعام القطط")).toBe("cat food");
    expect(normalize("حذاء نايك رجالي")).toBe("nike shoes men");
  });
  it("leaves longer words alone", () => {
    expect(normalize("كتبية")).not.toContain("books");
  });
});

describe("things with the same name", () => {
  const match = (q: string, t: string) => judge(queryWords(q), normalize(t).split(" ")).tier === "match";
  it("tells them apart", () => {
    expect(match("rolex", "Rolex: The Impossible Collection (2nd Edition)")).toBe(false);
    expect(match("chainsaw", "The Texas Chainsaw Massacre - PS5")).toBe(false);
    expect(match("chainsaw", "Makita Electric Chainsaw 16 inch")).toBe(true);
    expect(match("paint", "Paint brush 1 inch")).toBe(false);
    expect(match("paint", "Jotun Fenomastic Wall Paint 4L")).toBe(true);
    expect(match("coffee machine", "MHW Coffee Machine Filter 51mm")).toBe(false);
    expect(match("xbox series x", "Planet Coaster: Console Edition - Xbox Series X")).toBe(false);
    expect(match("baccarat rouge 540", "Impression of Baccarat Rouge 540, 50ml")).toBe(false);
    expect(match("earbuds", "Protective AirPods Case")).toBe(false);
  });
  it("knows shoes that do not say so", () => {
    const shop = buildIndex(Array.from({ length: 6 }, (_, i) => row(`Nike Dunk Low Retro ${i}`, i)));
    expect(search(shop, "nike shoes").hits.length).toBe(6);
  });
});
