import { describe, expect, it } from "vitest";
import { adDays, cheaper, isOld, monthName, postedDay } from "../posted";
import { buildIndex, search } from "../server/catalog";
import type { Row } from "../types";

const day = (s: string) => Date.parse(s) / 86_400_000;
const url = (ad: number, date: string) => `<url>\n<loc>https://www.bahcar.com/car-details/${ad}/kia-rio-2020-details</loc>\n<lastmod>${date}</lastmod></url>`;
const car = (over: Partial<Row>): Row => ({ s: "gccauto", u: `https://x/${Math.random()}`, t: "Kia Rio 2020", c: "car", x: 1, p: 3000, k: 1, ...over });

describe("when an ad was put online", () => {
  it("takes the day from changes to later ads", () => {
    // Ad 1 was changed in June 2026, but ads 2, 3 and 4 were already there in 2024.
    const days = adDays([url(1, "2026-06-20"), url(2, "2024-01-09"), url(3, "2024-01-10"), url(4, "2024-01-12"), url(5, "2026-12-01"), url(6, "2026-12-02"), url(7, "2026-12-03")].join("\n"));
    expect(days.get(1)).toBe(day("2024-01-12"));
    expect(days.get(2)).toBe(day("2024-01-09"));
    expect(days.get(7)).toBe(day("2026-12-03"));
  });
  it("is not misled by one wrong date", () => {
    const days = adDays([url(1, "2026-10-01"), url(2, "2026-10-02"), url(3, "2017-01-01"), url(4, "2026-10-04"), url(5, "2026-10-05")].join("\n"));
    expect(days.get(1)).toBe(day("2026-10-01"));
  });
  it("reads the date in the address of a photo", () => {
    expect(postedDay(car({ i: "https://gccautotrader.com/wp-content/uploads/2025/09/IMG_1517.jpg" }))).toBe(day("2025-09-30"));
    expect(postedDay(car({ i: "https://aldanacars.com/images/16406174021640617402WhatsApp_Image.jpeg" }))).toBe(day("2021-12-27"));
    expect(postedDay(car({ i: "https://www.saharamotorsbh.com/uploads/vehicles/main/1770215680_2j1d16NlpN.jpg" }))).toBe(day("2026-02-04"));
    expect(postedDay(car({ i: "https://cartea.oss-me-east-1.aliyuncs.com/dealer/5139bbc126b7ce1b.jpg" }))).toBeNull();
    // Only for car ads. A shop's shelf has no posting date.
    expect(postedDay(car({ c: "phones", i: "https://x/uploads/2023/09/a.jpg" }))).toBeNull();
  });
  it("is old after a year", () => {
    const now = Date.parse("2026-12-23");
    expect(isOld(car({ b: day("2025-12-24") }), now)).toBe(false);
    expect(isOld(car({ b: day("2025-12-01") }), now)).toBe(true);
    expect(isOld(car({}), now)).toBe(false);
  });
  it("names the month in both languages", () => {
    expect(monthName("2024-12", "en")).toBe("Dec 2024");
    expect(monthName("2024-01", "ar")).toBe("يناير 2024");
  });
  it("puts old ads behind the others, however cheap", () => {
    expect([{ price: 1, old: true as const }, { price: 5 }, { price: 3 }].sort(cheaper).map((x) => x.price)).toEqual([3, 5, 1]);
    const today = Math.floor(Date.now() / 86_400_000);
    const ix = buildIndex([car({ p: 2500, b: today - 800 }), car({ p: 3200, b: today - 5 }), car({ p: 2900, b: today - 40 }), car({ p: 3100 })]);
    for (const sort of ["price", "price-desc"] as const) {
      const { hits } = search(ix, "kia rio", { condition: "used", sort });
      expect(hits.map((h) => h.price)).toEqual(sort === "price" ? [2900, 3100, 3200, 2500] : [3200, 3100, 2900, 2500]);
    }
  });
});
