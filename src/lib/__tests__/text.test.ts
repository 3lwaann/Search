import { describe, expect, it } from "vitest";
import { normalize, oneTypo, pretty, queryWords } from "../text";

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
    expect(normalize("6.9-inch screen, 1,5 L")).toBe("6.9inch screen 1.5l");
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

describe("letters written in Arabic", () => {
  it.each([["سامسونج اس 25", "samsung s25"], ["جالكسي اس 25 الترا", "galaxy s25 ultra"], ["سامسونج ايه 56", "samsung a56"], ["ماك بوك اير ام 4", "macbook air m4"], ["بي ام دبليو اكس 5", "bmw x5"], ["galaxy s 25", "galaxy s25"], ["كور اي 5", "core i5"]])("%s is %s", (from, to) => expect(normalize(from)).toBe(to));
});

describe("the plus sign", () => {
  it.each([["Samsung Galaxy S24+ 5G", "samsung galaxy s24 plus 5g"], ["Redmi Note 14 Pro+", "redmi note 14 pro plus"], ["Tab S10 FE+, 256GB", "tab s10 fe plus 256gb"], ["8GB+128GB", "8gb 128gb"], ["Vitamin C+Zinc", "vitamin c zinc"], ["Ages 3+", "ages 3"]])("%s is %s", (from, to) => expect(normalize(from)).toBe(to));
});

describe("measures and names", () => {
  it.each([
    ["5 lbs", "5lb"], ["1 Litre", "1l"], ["زيت 1 لتر", "oil 1l"], ["500 gm", "500g"], ["Split AC 2 Ton", "split air conditioner 2ton"],
    ["مكيف جري 2 طن", "air conditioner gree 2ton"], ["كاميرا كانون", "camera canon"], ["ساعة هواوي واتش جي تي 6", "watch huawei watch gt 6"], ["Grand Theft Auto V", "gta 5"],
  ])("%s is %s", (from, to) => expect(normalize(from)).toBe(to));
  it.each([
    ["iphone 17 air", ["iphone", "air"]], ["king size bed", ["king", "bed"]], ["lv bag", ["louis", "vuitton", "bag"]], ["dining table 6 chairs", ["dining", "table", "6", "seater"]],
  ])("%s", (q, w) => expect(queryWords(q)).toEqual(w));
});

describe("pretty", () => {
  it.each([
    ["iphone 17 pro max 256", "iPhone 17 Pro Max 256GB"], ["pixel 10 pro", "Pixel 10 Pro"], ["roborock s8", "Roborock S8"], ["galaxy s25 ultra 512gb", "Galaxy S25 Ultra 512GB"],
    ["dyson v15", "Dyson V15"], ["a4 paper", "A4 paper"], ["bmw", "BMW"], ["nissan patrol 2016", "Nissan Patrol 2016"], ["samsung tv 55", "Samsung TV 55"], ["كنب", "كنب"],
  ])("%s", (q, name) => expect(pretty(q)).toBe(name));
});

describe("Arabic names inside other words", () => {
  it.each([["أكياس", "kia"], ["تركيا", "kia"], ["بروش", "pro"], ["بلسم", "plus"], ["التراث", "ultra"], ["كاجوال", "phone"], ["سعود", "oud"], ["سانفورد", "ford"]])("%s is not %s", (ar, en) => expect(normalize(ar)).not.toContain(en));
  it.each([["ايفون 18 بروماكس", "iphone 18 pro max"], ["كيا سبورتج", "kia"], ["جوالات", "phone"], ["دهن العود", "oud"], ["فورد", "ford"], ["256 جيجا", "256gb"], ["الترا", "ultra"], ["بلس", "plus"]])("%s has %s", (ar, en) => expect(normalize(ar)).toContain(en));
});
it.each([["كيا سبورتج 2020", "kia sportage 2020"], ["هوندا اكورد", "honda accord"], ["هيونداي سوناتا", "hyundai sonata"], ["تويوتا هايلكس", "toyota hilux"], ["النترا", "elantra"], ["أكياس القمامة", "trash bags"]])("reads %s as %s", (ar, en) => expect(normalize(ar)).toBe(en));
it.each(["205/55R16", "205/55 R16", "205 55r16", "P205/55ZR16", "205/55-16", "205/55/16"])("reads the tyre size %s", (t) => expect(normalize(t)).toContain("205x55r16"));
it("keeps a size with a load index", () => expect(normalize("245/45 R18 100W XL Primacy")).toBe("245x45r18 100w xl primacy"));

describe("everyday things in Arabic", () => {
  it.each([["كنزة", "sweater"], ["شموع", "candle"], ["قفازات", "gloves"], ["مرآة", "mirror"], ["لوح تقطيع", "cutting board"], ["كرسي ألعاب", "gaming chair"], ["كراسي العاب", "gaming chair"], ["العاب بلايستيشن 5", "ps5 games"], ["ألعاب", "toys"], ["الألعاب", "toys"], ["دراجة نارية", "motorcycle"], ["مضرب قولف", "golf club"]])("%s is %s", (ar, en) => expect(normalize(ar)).toBe(en));
  it.each([["نظارة موسكينو شمسية", "sunglasses موسكينو"], ["نظارات كولسون ويف الشمسية", "sunglasses كولسون ويف"], ["نظارة شمسية", "sunglasses"], ["شمسية", "umbrella"], ["كاميرا بالطاقة الشمسية", "camera solar"], ["لوح الطاقة الشمسية", "solar panel"], ["ألواح شمسية", "solar panel"], ["سخان شمسي", "سخان solar"]])("%s is %s", (ar, en) => expect(normalize(ar)).toBe(en));
  it("keeps a woman apart from a mirror", () => expect(normalize("يوم المرأة")).not.toContain("mirror"));
});
