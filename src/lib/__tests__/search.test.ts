import { describe, expect, it } from "vitest";
import { buildIndex, full, search as find, suggest, type Index, type SearchOptions } from "../server/catalog";
import type { Row } from "../types";
import { judge } from "../match";
import { normalize, queryWords } from "../text";

const search = (from: Index, q: string, o?: SearchOptions) => {
  const r = find(from, q, o);
  return { ...r, hits: r.hits.map((h) => full(from, h)), related: r.related.map((h) => full(from, h)), unpriced: r.unpriced.map((h) => full(from, h)) };
};
const row = (t: string, p: number | null, extra: Partial<Row> = {}): Row => ({ s: "extra", u: `https://www.extra.com/${t}`, t, p, k: 1, ...(p === null ? {} : { at: 1 }), ...extra });

const ix = buildIndex([
  row("Apple iPhone 17 Pro Max 256GB Silver", 579.99),
  row("Apple iPhone 17 Pro Max 5G, 6.9 inch, 256 GB, Blue", 540, { s: "ishop" }),
  row("Apple iPhone 17 Pro Max 512GB", 690),
  row("Apple iPhone 17 256GB Black", 380),
  row("iPhone 17 Pro Max Silicone Case with MagSafe", 9.9),
  row("iPhone 17 Pro Max 256GB", 500, { s: "myg", k: 0 }),
  row("Refurbished iPhone 17 Pro Max 256GB", 430, { s: "ourshopee", x: 1 }),
  row("iPhone 17 Pro Max 256GB", 4790, { s: "asas", cur: "SAR" }),
  row("iPhone 17 Pro Max 256GB Orange", 560, { s: "kewalram" }),
  row("iPhone 17 Pro Max 256GB booking", 20, { s: "kewalram" }),
  row("iPhone 17 Pro Max 256GB Green", null),
  row("Toyota Land Cruiser 2019", 15000, { s: "bahcar", x: 1 }),
]);
const titles = (h: { title: string }[]) => h.map((x) => x.title);

describe("search", () => {
  it("lists the exact product cheapest first, with sold-out items last", () => {
    const r = search(ix, "iphone 17 pro max 256 gb");
    expect(r.hits.map((h) => h.price)).toEqual([480.277, 540, 560, 579.99, 500]);
    expect(r.hits.at(-1)!.inStock).toBe(false);
  });
  it("shows the store's own currency next to the converted price", () => {
    const h = search(ix, "iphone 17 pro max 256gb").hits.find((x) => x.store === "asas")!;
    expect(h.original).toEqual({ amount: 4790, currency: "SAR" });
  });
  it("moves cases out of the main list", () => {
    const r = search(ix, "iphone 17 pro max");
    expect(titles(r.hits)).not.toContain("iPhone 17 Pro Max Silicone Case with MagSafe");
    expect(r.related.find((h) => h.reason === "accessory")).toBeTruthy();
  });
  it("still finds cases when a case is what you want", () => {
    expect(titles(search(ix, "iphone 17 pro max case").hits)).toEqual(["iPhone 17 Pro Max Silicone Case with MagSafe"]);
  });
  it("does not answer iPhone 17 with an iPhone 17 Pro Max", () => {
    const r = search(ix, "iphone 17 256gb");
    expect(titles(r.hits)).toEqual(["Apple iPhone 17 256GB Black"]);
    expect(r.related.every((h) => h.reason)).toBe(true);
  });
  it("flags prices that are too low to be true", () => {
    const r = search(ix, "iphone 17 pro max 256gb");
    expect(r.related.find((h) => h.reason === "low-price")!.price).toBe(20);
  });
  it("keeps used items out of new results and the other way round", () => {
    expect(search(ix, "iphone 17 pro max 256gb").hits.some((h) => h.used)).toBe(false);
    expect(titles(search(ix, "iphone 17 pro max", { condition: "used" }).hits)).toEqual(["Refurbished iPhone 17 Pro Max 256GB"]);
    expect(titles(search(ix, "used land cruiser").hits)).toEqual(["Toyota Land Cruiser 2019"]);
  });
  it("fixes one typing mistake and says so", () => {
    const r = search(ix, "ophone 17 pro max 256 gb");
    expect(r.corrected).toBe("iphone 17 pro max 256gb");
    expect(r.hits.length).toBe(5);
  });
  it("drops a word nothing matches and says so", () => {
    const r = search(ix, "iphone 17 pro max zzzzqq");
    expect(r.ignored).toEqual(["zzzzqq"]);
    expect(r.hits.length).toBeGreaterThan(0);
  });
  it("reports matches that still need a price", () => {
    expect(titles(search(ix, "iphone 17 pro max 256gb").unpriced)).toEqual(["iPhone 17 Pro Max 256GB Green"]);
  });
  it("filters by region, store and price", () => {
    expect(search(ix, "iphone 17 pro max 256gb", { region: "gulf" }).hits.map((h) => h.store)).toEqual(["asas"]);
    expect(search(ix, "iphone 17 pro max 256gb", { stores: ["ishop"] }).hits.length).toBe(1);
    expect(search(ix, "iphone 17 pro max 256gb", { max: 550, inStock: true }).hits.length).toBe(2);
  });
  it("opens on Bahrain when enough stores here have it, and everywhere when not", () => {
    const abroad = { s: "iherb" };
    const shop = buildIndex([row("Yoga Mat Blue", 5), row("Yoga Mat Red", 6), row("Yoga Mat Thick", 7, { s: "decathlon" }), row("Yoga Mat Cork", 8, { s: "decathlon" }), row("Yoga Mat Slim", 2, abroad), row("Yoga Block", 1, abroad), row("Yoga Block Cork", 3)]);
    const mats = search(shop, "yoga mat", { region: "home" });
    expect(mats.region).toBe("bahrain");
    expect(mats.hits.map((h) => h.price)).toEqual([5, 6, 7, 8]);
    expect(mats.places).toEqual({ bahrain: 4, gulf: 0, world: 1 });
    expect(search(shop, "yoga mat").hits[0].price).toBe(2);
    const blocks = search(shop, "yoga block", { region: "home" });
    expect(blocks.region).toBe("all");
    expect(blocks.hits.map((h) => h.price)).toEqual([1, 3]);
  });
  it("judges prices abroad by what the thing costs in Bahrain", () => {
    const shop = buildIndex([
      ...[460, 470, 480, 490].map((p, i) => row(`Apple iPhone 17 Pro Max 256GB ${["Blue", "Silver", "Orange", "Black"][i]}`, p)),
      ...Array.from({ length: 20 }, (_, i) => row(`Flower Set ${i}, iPhone 17 Pro Max`, 28 + i, { s: "iherb" })),
    ]);
    expect(search(shop, "iphone 17 pro max").hits.map((h) => h.price)).toEqual([460, 470, 480, 490]);
  });
  it("puts consoles before bags and controllers", () => {
    const shop = buildIndex([row("Sony PS5 Slim Disc Edition 1TB", 200), row("PS5 Pro 2TB", 330), row("PS5 Travel Bag", 8), row("PS5 DualSense Controller", 27)]);
    expect(titles(search(shop, "playstation 5").hits)).toEqual(["Sony PS5 Slim Disc Edition 1TB"]);
    expect(titles(search(shop, "ps5 controller").hits)).toEqual(["PS5 DualSense Controller"]);
  });
  it("keeps a console whose title lists its controllers", () => {
    const shop = buildIndex([row("Sony PlayStation 5 Slim Disc Edition Console, 2 DualSense Controllers", 210), row("PS5 Console Cover", 9)]);
    expect(titles(search(shop, "ps5").hits)).toEqual(["Sony PlayStation 5 Slim Disc Edition Console, 2 DualSense Controllers"]);
  });
  it("puts title matches before items that only share a department", () => {
    const laptops = Array.from({ length: 5 }, (_, i) => row(`Lenovo Laptop ${i}`, 200 + i));
    const shop = buildIndex([...laptops, row("Network switch 5 port", 7, { c: "Laptop" }), row("Apple MacBook Air 13", 300)]);
    const r = search(shop, "laptop");
    expect(titles(r.hits)).toContain("Apple MacBook Air 13");
    expect(r.related.map((h) => h.reason)).toEqual(["department"]);
  });
  it("joins colours of one product at one price", () => {
    const shop = buildIndex([row("Galaxy S25 256GB Black", 200), row("Galaxy S25 256GB Icy Blue", 200), row("Galaxy S25 256GB Black", 210)]);
    expect(search(shop, "galaxy s25").hits.map((h) => [h.price, h.more])).toEqual([[200, 1], [210, undefined]]);
  });
  it("suggests real products while typing", () => {
    expect(suggest(ix, "ipho")[0][0]).toMatch(/iphone 17/i);
  });
});

describe("things that only mention the product", () => {
  const tier = (q: string, title: string) => judge(queryWords(q), normalize(title).split(" ")).tier;

  it("keeps monitors and wheels out of a console search", () => {
    expect(tier("ps5", 'Gameon 22" 120Hz Gaming Monitor, PS5 Support')).toBe("related");
    expect(tier("ps5", "هوري عجلة قيادة لجهاز بلايستيشن 5")).toBe("related");
    expect(tier("ipad", "شاشة ايباد 8 لاجهزة ايباد الجيل الثامن")).toBe("related");
    expect(tier("ps5", "Sony PlayStation 5 Slim Disc Edition 1TB Console")).toBe("match");
  });

  it("keeps liners, moulds and make-up sponges out of kitchen machines", () => {
    expect(tier("air fryer", "Full Circle, Air Fryer Liners, Compostable, 50 Ct")).toBe("related");
    expect(tier("treadmill", "Treadmill Lubricant Oil")).toBe("related");
    expect(tier("treadmill", "Treadmill K500")).toBe("match");
    expect(tier("air fryer", "Zen Digital Air Fryer With 5 Accessories, 8L")).toBe("match");
    expect(tier("oven", "Fest Classic Top Round Oven Plate No.26cm")).toBe("related");
    expect(tier("oven", "Beko built-in oven 71L")).toBe("match");
    expect(tier("blender", "Peach Beauty Blender - 3 pcs")).toBe("related");
    expect(tier("blender", "Philips Blender 2L 600W")).toBe("match");
    expect(normalize("French Oud / عطر فرنسي عود")).not.toContain("oven");
    expect(normalize("فرن كهربائي 45 لتر")).toContain("oven");
  });

  it("keeps a laptop that lists its keyboard", () => {
    expect(tier("macbook air", "Apple MacBook Air M5 13.6-inch Laptop, 16GB RAM, Backlit Magic Keyboard")).toBe("match");
    expect(tier("macbook air", "Magic Keyboard for MacBook Air")).toBe("related");
  });

  it("does not take things made for a product, or copies, for the product", () => {
    expect(tier("playstation 5", "مشغل تحكم عن بعد للبلاي ستيشن 5 - من سوني")).toBe("related");
    expect(tier("ps5", "Sony PlayStation 5 Slim Disc Edition")).toBe("match");
    expect(tier("airpods pro", "بيلك - سماعة ايربودز برو اصدار 4")).toBe("related");
    expect(tier("airpods", "INKAX AIRPOD T02A-U")).toBe("related");
    expect(tier("airpods", "AirPods - Wireless Bluetooth Earbuds in White")).toBe("related");
    expect(tier("airpods pro", "Apple AirPods Pro 2nd generation")).toBe("match");
    expect(tier("airpods pro", "AirPods Pro 2 USB-C")).toBe("match");
    expect(tier("iphone 16", "أبل آيفون 16 باللون الأسود")).toBe("match");
  });

  it("knows that the last word of a name is the product", () => {
    expect(tier("bike", "Bike Water Bottle Cap")).toBe("related");
    expect(tier("tent", "2 Guy Ropes and 4 Guy Lines for Tent")).toBe("related");
    expect(tier("perfume men", "Oud Perfume for Men")).toBe("match");
    expect(tier("dress", "Casio Womens Analog Dress Watch LTP-V005D")).toBe("related");
    expect(tier("luggage", "Geepas GLS46510 Portable Luggage Scale")).toBe("related");
    expect(tier("bike", "Mountain Bike 27.5 inch ST100")).toBe("match");
    expect(tier("casio watch", "Casio Mens Black Leather Strap Analog Watch MTP-V004L")).toBe("match");
    expect(tier("casio watch", "Leather Strap for Casio Watch 18mm")).toBe("related");
    expect(tier("apple watch", "Apple Watch Sport Band 45mm")).toBe("related");
    expect(tier("ikea desk", "IKEA SANDLOPARE Desk pad - multicolour")).toBe("related");
    expect(tier("ikea desk", "IKEA TORALD Desk - white 65x40 cm")).toBe("match");
    expect(tier("watch", "Casio Dress Watch")).toBe("match");
    expect(tier("sofa", "Aisha 1 Seater Fabric Sofa with Table")).toBe("match");
    expect(queryWords("samsung tv 55")).toContain("55inch");
  });

  it("keeps cleaning products and toys away from household things", () => {
    expect(tier("fridge", "Dr. Beckmann - Fridge And Microwave Cleaner - 250 ml")).toBe("related");
    expect(tier("fridge", "Mini World Refrigerator Collectable Playset")).toBe("related");
    expect(tier("vacuum", "Dyson V8 Cordless Vacuum Cleaner")).toBe("match");
    expect(tier("carpet cleaner", "Bissell Carpet Cleaner")).toBe("match");
    expect(tier("kitchen toy", "Pretend Kitchen Toy Set")).toBe("match");
  });

  it("counts an extra only when it is close to the name of an ordinary thing", () => {
    expect(tier("refrigerator", "Zenet, Top Mount Refrigerator, 110L, Silver")).toBe("match");
    expect(tier("refrigerator", "Zen Double Door Refrigerator 190L Silver Finish with Lock, Bottle Holder")).toBe("match");
    expect(tier("washing machine", "Professional Washing Machine Cleaning Service")).toBe("related");
    expect(tier("running shoes", "Drawstring Shoe Bag Running Backpack")).toBe("related");
    expect(tier("running shoes", "Run Active Grip Men's Running Shoes")).toBe("match");
  });

  it("answers a console search with consoles, then the games", () => {
    expect(tier("ps5", "Spider-Man 2 PS5")).toBe("related");
    expect(tier("playstation 5", "EA SPORTS FC 26 Standard Edition PS5")).toBe("related");
    expect(tier("ps5 games", "Spider-Man 2 PS5 Game")).toBe("match");
    expect(tier("spiderman ps5", "Spiderman Remastered PS5")).toBe("match");
    expect(tier("ps5", "PlayStation | PS5 Digital Edition bahrain")).toBe("match");
    expect(tier("ps5 slim", "Sony, PS5, Digital Edition Slim")).toBe("match");
    expect(tier("nintendo switch 2", "Nintendo Switch 2, Light Blue and Light Red")).toBe("match");
    expect(tier("nintendo switch 2", "Nintendo Switch™ 2 Camera")).toBe("related");
    expect(tier("nintendo switch 2", "Mario Kart World-Nintendo SWITCH-2")).toBe("related");
    expect(tier("nintendo switch", "Nintendo Switch – OLED Model")).toBe("match");
  });

  it("keeps things from other shelves out", () => {
    expect(tier("laptop", "Maxi Spiral Polypropylene 1 Subject Notebook")).toBe("related");
    expect(tier("laptop", "Lenovo Notebook 14 Ryzen 5")).toBe("match");
    expect(tier("perfume", "SADOER Perfume Luxury Moist Hand Cream")).toBe("related");
    expect(tier("perfume", "Oud Perfume Gift Set with Shower Gel")).toBe("match");
    expect(tier("قهوة", "SADOER Bubble Milk Tea Coffee & Vanilla Hand Cream")).toBe("related");
    expect(tier("coffee", "Brazilian Coffee Beans 1/2 KG")).toBe("match");
    expect(tier("mattress", "Puppy Cat Mattress Leoni")).toBe("related");
    expect(tier("gold ring", "Gold Hair Rings Set")).toBe("related");
    expect(tier("air fryer", "ورق قلاية هوائية دائري 16 سم – 50 حبة")).toBe("related");
    expect(tier("abaya", "مناديل تنظيف العباية Abaya Cleaning Wipes")).toBe("related");
    expect(tier("drill", "HSS drill bit 3.0mm diameter")).toBe("related");
    expect(tier("ps5", "أغطية سيليكون لعصا التحكم PS5")).toBe("related");
    expect(normalize("تعليقة سيارة معطرة")).not.toContain("perfume");
  });

  it("reads Arabic with the definite article", () => {
    expect(normalize("الثلاجة")).toBe("refrigerator");
    expect(normalize("بروتين")).toBe("protein");
    expect(normalize("جالكسي الترا")).toBe("galaxy ultra");
  });
});

describe("words that do not fit together", () => {
  const row = (t: string, i: number): Row => ({ s: "extra", u: `https://a.example/${i}`, t, p: 400 + i, k: 1, at: 1 });
  const shop = buildIndex([
    ...["12", "14", "15"].map((n, i) => row(`iPhone ${n} Pro Max, 256, Silver`, i)),
    row("iPhone 14 Pro Max 128GB Purple", 5),
    row("Apple iPhone 17 Pro Max 256GB Silver", 6),
    row("Apple iPhone 17 Pro Max 512GB Blue", 7),
  ]);
  const first = (q: string) => full(shop, find(shop, q).hits[0]).title;
  it("reads 256 as a size next to a phone", () => {
    expect(first("iphone 17 pro max 256")).toBe("Apple iPhone 17 Pro Max 256GB Silver");
    expect(first("iphone 15 pro max 256gb")).toBe("iPhone 15 Pro Max, 256, Silver");
    expect(queryWords("windsor newton 256 brush")).toContain("256");
  });
  it("gives up the colour before the model", () => {
    expect(first("iphone 17 pro max purple")).toContain("iPhone 17 Pro Max");
    expect(find(shop, "iphone 17 pro max purple").ignored).toEqual(["purple"]);
  });
  it("shows the model when nobody has that size", () => {
    const r = find(shop, "iphone 17 pro max 2tb");
    expect(full(shop, r.hits[0]).title).toContain("iPhone 17 Pro Max");
    expect(r.ignored).toEqual(["2tb"]);
  });
  it.each([["samsung s24 ultra", "galaxy s24 ultra"], ["s25 ultra 512", "galaxy s25 ultra 512gb"], ["17 pro max", "iphone 17 pro max"], ["17 pro 256gb", "iphone 17 pro 256gb"], ["samsung tv", "samsung tv"], ["samsung galaxy a56", "galaxy a56"], ["17 pro tools", "17 pro tools"]])("%s is %s", (q, all) => expect(queryWords(q).join(" ")).toBe(all));
});

describe("Samsung phones", () => {
  const row = (t: string, i: number, p: number): Row => ({ s: "extra", u: `https://a.example/${i}`, t, p, k: 1, at: 1 });
  const shop = buildIndex([row("Samsung Galaxy S24, 5G, 128GB", 1, 229), row("Samsung S24 256GB", 2, 240), row("Samsung Galaxy S24, Vegan Leather Case, Black", 3, 10), row("Green Lion Samsung S24 Crystal Clear Case", 4, 3), row("Smartix Magnetic Bundle for Samsung S24", 5, 9)]);
  it.each(["samsung galaxy s24", "samsung s24", "galaxy s24"])("%s is the phone, not a case", (q) => expect(find(shop, q).hits.map((h) => h.price)).toEqual([229, 240]));
});

describe("what people really type", () => {
  const list = (...rows: Row[]) => buildIndex(rows);
  it("does not hide games behind the price of the console", () => {
    expect(titles(search(list(row("EA Sports FC 26 PS5", 11)), "fc 26 ps5").hits)).toEqual(["EA Sports FC 26 PS5"]);
  });
  it("does not answer a model nobody sells with something else by the same maker", () => {
    const r = search(list(row("Roborock main brush", 4), row("Roborock S7 vacuum", 150)), "roborock s8");
    expect(r.hits).toEqual([]);
    expect(r.related).toHaveLength(2);
  });
  it("shows the nearest models before their cases", () => {
    const r = search(list(row("Case for Pixel 10 Pro", 3), row("Google Pixel 9", 200), row("Google Pixel 6", 90), row("Google Pixel 10 Pro XL", 400)), "pixel 10 pro");
    expect(r.hits).toEqual([]);
    expect(titles(r.related)).toEqual(["Google Pixel 10 Pro XL", "Google Pixel 9", "Google Pixel 6", "Case for Pixel 10 Pro"]);
  });
  it("lets go of the maker before the thing itself", () => {
    const r = search(list(row("Omron relay socket", 6), row("Beurer blood pressure monitor", 15)), "omron blood pressure");
    expect(titles(r.hits)).toEqual(["Beurer blood pressure monitor"]);
    expect(r.ignored).toEqual(["omron"]);
  });
  it("puts baby shoes behind the shoe", () => {
    const r = search(list(row("Nike Dunk Low Infant", 18), row("Nike Dunk Low", 45), row("Nike Dunk Low Women's", 43), row("Nike Dunk Low Retro", 46)), "nike dunk low");
    expect(r.hits.map((h) => h.price)).toEqual([43, 45, 46]);
    expect(search(list(row("Nike Dunk Low Infant", 18), row("Nike Dunk Low", 45)), "nike dunk low infant").hits.map((h) => h.price)).toEqual([18]);
  });
  it.each([
    ["rtx 5070", "Gaming PC Ryzen 5 7600X RTX 5070 1TB"], ["windows 11 pro", "Lenovo laptop Windows 11 Pro"], ["galaxy ring", "Cosmic crush ring galaxy"],
    ["pampers size 5", "Pampers Size 3, 5 to 9 kg"], ["galaxy z fold 512gb", "Samsung Galaxy Z Fold 256GB/512GB, 256GB"], ["garden hose", "Garden hose connector"],
    ["tuna", "Adult cat food tuna"], ["guitar", "Guitar T-Shirt black"], ["nuts", "SS nut 316 8mm"],
  ])("%s is not %s", (q, title) => expect(judge(queryWords(q), normalize(title).split(" ")).tier).toBe("related"));
  it("reads the number that belongs to the name", () => {
    expect(judge(["iphone", "18"], normalize("Apple iPhone 16 Pro Max 1TB 5G iOS 18").split(" ")).reason).toBe("other-model");
    expect(judge(["iphone", "15", "case"], normalize("Case for iPhone 17/16/15").split(" ")).tier).toBe("match");
    expect(judge(["iphone", "16", "pro"], normalize("iPhone 16 Pro 256GB iOS 18").split(" ")).tier).toBe("match");
  });
  it("finds tyres and batteries for cars", () => {
    expect(titles(search(list(row("Michelin Pilot Sport 4S Car Tyre", 158), row("Scooter tire", 5)), "كفرات سيارة").hits)).toEqual(["Michelin Pilot Sport 4S Car Tyre"]);
  });
});
