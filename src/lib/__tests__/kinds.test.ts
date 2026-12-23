import { describe, expect, it } from "vitest";
import { isNamesake, isScaleModel, leastPrice, partPrice } from "../kinds";
import { judge } from "../match";
import { normalize, queryWords, words } from "../text";
import { buildIndex, full, search } from "../server/catalog";
import type { Row } from "../types";

const least = (q: string, used = false) => leastPrice(queryWords(q), used);
const tier = (q: string, t: string) => judge(queryWords(q), words(t)).tier;

describe("lowest believable price", () => {
  it("knows ordinary things in English and Arabic", () => {
    expect(least("fridge")).toBeGreaterThan(10);
    expect(least("ثلاجة")).toBe(least("fridge"));
    expect(least("كنب")).toBe(least("sofa"));
    expect(least("samsung washing machine 8kg")).toBeGreaterThan(10);
    expect(least("غسالة الصحون")).toBe(least("dishwasher"));
  });
  it("goes by the last thing named", () => {
    expect(least("laptop bag")).toBe(0);
    expect(least("fridge magnet")).toBe(0);
    expect(least("tv stand")).toBe(0);
    expect(least("gaming chair")).toBeGreaterThan(least("chair"));
    expect(least("iphone 17 case")).toBe(0);
    expect(least("oven mitt")).toBe(0);
    expect(least("lipstick")).toBe(0);
  });
  it("is lower for small and used things", () => {
    expect(least("mini fridge")).toBeLessThan(least("fridge"));
    expect(least("fridge", true)).toBeLessThan(least("fridge"));
  });
  it("gives way when shops have hardly anything above it", () => {
    expect(partPrice(["refrigerator"], [2, 3, 4])).toBe(0);
    expect(partPrice(["refrigerator"], [2, 90, 100, 110])).toBeGreaterThan(0);
  });
});

describe("other things with the same name", () => {
  it("tells them apart", () => {
    expect(tier("freezer", "Arctic Liquid Freezer III 240 AIO")).toBe("related");
    expect(tier("freezer", "Zenet Chest Freezer 140L")).toBe("match");
    expect(tier("tv", "Supreme TV Unit with 2 Doors up to 65 inches")).toBe("related");
    expect(tier("tv", "Samsung 43 Inch Smart Crystal LED TV 4K")).toBe("match");
    expect(tier("air conditioner", "Solenoid Air Control Valve, AC 120V")).toBe("related");
    expect(tier("split ac", "Kelon Split AC 1.5 Ton")).toBe("match");
    expect(tier("tablet", "Hair Growth Supplement, 60 Tablets")).toBe("related");
    expect(tier("bed", "Raised Garden Bed Kit")).toBe("related");
    expect(tier("sofa", "Fabric Sofa with Table")).toBe("match");
    expect(tier("bed frame", "Metal Bed Frame 120x200")).toBe("match");
    expect(tier("wax heater", "Pro Wax Heater 200")).toBe("match");
    expect(tier("phone", "Spigen iPhone 14 Plus Crystal Hybrid Case")).toBe("related");
    expect(isNamesake(["mouse"], words("Catnip Cat Toy Mouse"))).toBe(true);
    expect(isScaleModel(words("Sofa 1:50"))).toBe(true);
  });
  it("reads a chip name as a chip name", () => {
    expect(tier("macbook pro", "Apple MacBook Neo, A18 Pro, 256GB")).toBe("related");
    expect(tier("macbook pro", "Apple MacBook Pro 14 inch, M4 Pro")).toBe("match");
  });
});

describe("in a full search", () => {
  const row = (t: string, p: number, s = "extra"): Row => ({ s, u: `https://x.com/${t}`, t, p, k: 1, at: 1 });
  const ix = buildIndex([row("Fridge Thermometer Digital", 2), row("Refrigerator Water Bottle Shelf", 3), row("LG Refrigerator 300L", 180), row("Hisense Refrigerator 90L", 59), row("Midea Refrigerator 120L", 69), row("Refrigerator Model B", 1)]);
  it("lists the thing itself and keeps parts below it", () => {
    const r = search(ix, "fridge");
    expect(r.hits.map((h) => h.price)).toEqual([59, 69, 180]);
    expect(r.related.map((h) => full(ix, h).reason)).toContain("part");
  });
  it("leaves out one word when no title has them all", () => {
    const shop = buildIndex([row("Sony PS5 Slim Console 1TB", 170), row("Sony PS5 Digital Console", 160)]);
    const r = search(shop, "sony ps5 console silver");
    expect(r.hits).toHaveLength(2);
    expect(r.ignored).toEqual(["silver"]);
  });
  it("reads bicycle as bike", () => {
    const shop = buildIndex([row("Children's Bicycle Helmet", 14), row("City Bicycle 26 inch", 90)]);
    expect(search(shop, "bike").hits.map((h) => h.price)).toEqual([90]);
  });

  it.each([
    ["bike", "Kissing Couple With Bike"],
    ["handbag", "Gentle Day Purse-Ready Pack Cotton Liner & Pad"],
    ["handbag", "Small Handbag Ceramic Vases"],
    ["cap", "END CAP PLASTIC 25"],
    ["coat", "Glass Shine Top Coat Clear"],
    ["honey", "Cuticle Revitalizer Oil Honey Peach"],
    ["belt", "حزام شنطة ذهبي"],
    ["jeans", "يارن ارت جينز 79"],
    ["shampoo", "Maxclean Abaya Shampoo 1 Ltr"],
    ["tennis racket", "Table Tennis Racket Giant Dragon"],
    ["vitamin d", "BERIGHT VITAMIN D RAPID TEST"],
    ["high chair", "Little Senses Highchair Toy"],
    ["phone", "Belkin Power Bank 30W with Integrated USB-C Cable for phone"],
    ["curtains", "IKEA RACKA Curtain rod - black 70-120 cm"],
    ["engine oil", "ENGINE OIL DRAIN PLUG GASKET 09160-18031"],
    ["vitamin c", "BIOAQUA Vitamin C Whitening Facial Mask"],
    ["suitcase", "Pink Suitcase Travel Luggage Tag"],
    ["gold ring", "Vintage Gold-Tone Gemstone Butterfly Ring"],
    ["screen", "Twisted Minds Monitor Arm for Screens up to 32"],
  ])("does not answer %s with %s", (q, title) => expect(isNamesake(queryWords(q), normalize(title).split(" "))).toBe(true));

  it.each([
    ["curtains", "IKEA TERESIA Sheer curtains, 1 pair"],
    ["engine oil", "Valvoline Engine Oil Synthetic, Gasoline"],
    ["vitamin c", "NOW Foods, C-1000 Vitamin C, 60 Tablets"],
    ["sofa", "Buttoned Sofa, With 2 Cushions"],
    ["keyboard", "Logitech MK220 Keyboard with Mouse"],
  ])("answers %s with %s", (q, title) => expect(isNamesake(queryWords(q), normalize(title).split(" "))).toBe(false));
});

describe("small tries of perfume", () => {
  const row = (t: string, p: number, i: number): Row => ({ s: "jalila", u: `https://x.bh/${i}`, t, p, k: 1 });
  const shop = buildIndex([row("Lattafa Khamrah, 3ml", 1.1, 1), row("Lattafa Khamrah EDP 100ml", 9, 2), row("Lattafa Khamrah Qahwa 100 ml", 10, 3), row("Khamrah by Lattafa 100ML", 11, 4)]);
  it("come after the bottle", () => {
    expect(search(shop, "lattafa khamrah").hits[0].price).toBe(9);
  });
  it("come first for someone who asks for them", () => {
    expect(search(shop, "lattafa khamrah 3ml").hits[0].price).toBe(1.1);
  });
});

describe("things the scanner sees", () => {
  it("does not show a namesake for a short search", () => {
    for (const [q, title] of [["shorts", "Short Classic Tea Cup"], ["tie", "Basic Hair Tie"], ["hammer", "SDS plus hammer drill 6mm"], ["guitar", "100% Sahara Guitar"], ["soap", "Royal Soap Dish"], ["cutlery", "Pyramid Cutlery Stand"], ["ريموت", "Grey Remote Control Teether"], ["football", "Football Hats"], ["motorcycle", "Motorcycle Headlight High Low Beam"]])
      expect([q, isNamesake(queryWords(q), words(title))]).toEqual([q, true]);
  });
  it("keeps the thing itself", () => {
    for (const [q, title] of [["shorts", "Mens Linen Shorts Navy"], ["tie", "Harry Potter Tie"], ["hammer", "Machinist hammer 100g"], ["guitar", "Yamaha F310 Acoustic Guitar"], ["soap", "Pears Soap 125g"], ["drum", "Pearl Snare Drum 14 inch"], ["guitar case", "Hard Guitar Case"], ["soap dish", "Royal Soap Dish"], ["hair tie", "Basic Hair Tie"], ["camera lens", "Canon EF 50mm Camera Lens"]])
      expect([q, isNamesake(queryWords(q), words(title))]).toEqual([q, false]);
  });
});
