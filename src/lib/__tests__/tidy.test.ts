import { describe, expect, it } from "vitest";
import { carName, pageTitle, tidy, tidyTitle } from "../tidy";

describe("cleaning titles", () => {
  it("repairs letters saved with the wrong alphabet", () => {
    expect(tidyTitle("SADOER Perfume Hand Cream â€“ Lovely Fragrance")).toBe("SADOER Perfume Hand Cream – Lovely Fragrance");
    expect(tidyTitle("Miss SweetÂ® Abaya Wipes")).toBe("Miss Sweet® Abaya Wipes");
    expect(tidyTitle("La LumiÃ¨re Zine")).toBe("La Lumière Zine");
    expect(tidyTitle("Pâté for cats, Château, crème brûlée")).toBe("Pâté for cats, Château, crème brûlée");
  });
  it("takes shop names and leftovers out", () => {
    expect(tidyTitle("Sony DualSense | Gamers Point Bahrain")).toBe("Sony DualSense");
    expect(tidyTitle("Sweet Dreams Pajama Set, 9M &#8211; 12M")).toBe("Sweet Dreams Pajama Set, 9M – 12M");
    expect(tidyTitle("Women’s ruffle midi skirt (Copy), XL")).toBe("Women’s ruffle midi skirt, XL");
  });
});

it.each([
  ["Gentle Day Cotton Liner - 2 Pc Set in Bahrain | Mumzworld", "Gentle Day Cotton Liner - 2 Pc Set"], ["Buy Girls Panel Trainer Online in Bahrain from Matalan", "Girls Panel Trainer"],
  ["Gaming PC in Bahrain", "Gaming PC"], ["RTX 5060 Ti Graphics Card in Bahrain– GDDR7", "RTX 5060 Ti Graphics Card– GDDR7"], ["2019 BMW X5 for Sale in Bahrain, 9,000 BHD", "2019 BMW X5"], ["Made in Bahrain Mug", "Made in Bahrain Mug"],
])("%s", (title, name) => expect(pageTitle(title)).toBe(name));
it("drops tags inside a title", () => expect(tidyTitle("Inner Sheet <b>Galaxy S26</b><br/>")).toBe("Inner Sheet Galaxy S26"));

describe("things that are not for sale", () => {
  const kept = (t: string) => tidy({ s: "extra", u: "", t, p: 1 }) !== null;
  it.each(["test", "Test Product 4", "Testing Mobile application", "TEST 3", "Payment Link", "Fast pay", "Invoice 94373", "invoice 95521", "Delivery", "توصيل, 1.000", "Shipping Protection", "Gift Card", "E-Gift Card - 50 AED", "Digital Gift Card", "Route Package Protection", "Donation", "Nissan Kicks (Monthly)", "The Blush Garden Dazza – Customizable Rental Package", "17 Pro Max Master Copy", "18 Pro Max - M@ster Copy", "Copy AirPods Pro", "يد تحكم بلايستيشن 4 | كوبي 1", "رسوم شحن مخفض"])("drops %s", (t) => expect(kept(t)).toBe(false));
  it.each(["Test Pencil", "iTunes Gift Card 50 USD", "Gift card holder", "Tip Top Cleaner", "Test Tube Stand A-10434", "Dummy Book, gucci", "Invoice book 50 sheets", "Apple Pay sticker", "Canon A4 Copy Paper", "HP Printer, Print, Copy, Scan", "تجربة في النقد", "Delivery bag for bikes", "Printer, copy and scan", "Dinosaur Copy Colour", "بطاقة رسومات RTX 4090", "Monthly planner"])("keeps %s", (t) => expect(kept(t)).toBe(true));
});

describe("cars and old prices", () => {
  it.each([["2022 MG MG MG5", "2022 MG MG5"], ["2020 Mazda Mazda 3", "2020 Mazda 3"], ["2014 Hyundai Santa Fe SantaFe SEL", "2014 Hyundai Santa Fe SEL"], ["2016 Land Rover RangeRover Sport Sport SC", "2016 Land Rover Range Rover Sport SC"], ["2023 JAC JAC", "2023 JAC"], ["2020 Toyota LandCruiser GXR", "2020 Toyota Land Cruiser GXR"], ["2019 Mercedes Benz C-Class C 200", "2019 Mercedes Benz C-Class C 200"], ["2008 Peugeot 2008 2008", "2008 Peugeot 2008 2008"]])("%s is %s", (from, to) => expect(carName(from)).toBe(to));
  it("drops an old price nobody asked", () => {
    expect(tidy({ s: "extra", u: "", t: "Dell Latitude", p: 544, o: 3442 })?.o).toBeUndefined();
    expect(tidy({ s: "extra", u: "", t: "Dell Latitude", p: 544, o: 900 })?.o).toBe(900);
  });
});

describe("car parts named by their picture", () => {
  const part = (t: string, file = "") => tidy({ s: "motolines", u: "x", t, p: 30, i: `https://motolines.com/products/wc/${file}`, k: 1 })?.t;
  it.each([
    ["Pilot Sport 4S", "2025_05_michelin-pilot-sport-4s-i-1-1-1.png", "Michelin Pilot Sport 4S Car Tyre"],
    ["RideMax G-118", "2025_05_goodride_RIDEMAX_G118-i.png", "Goodride RideMax G-118 Car Tyre"],
    ["All-Terrain T/A KO3", "2025_05_BF-GOODRICH-KO-Left-side-Picture.png", "BFGoodrich All-Terrain T/A KO3 Car Tyre"],
    ["215/55 R17 94V Primacy 5 Michelin", "Michelin-Primacy-5-scaled.png", "215/55 R17 94V Primacy 5 Michelin Car Tyre"],
    ["Zeetex 115D31L (95AH) SMF", "", "Zeetex 115D31L (95AH) SMF Car Battery"],
    ["Blue Dynamic", "2024_07_VARTA-BLUE-MF55D23L.png", "Varta Blue Dynamic Car Battery"],
    ["Airtex Water Pump AW7141", "man-1.jpg", "Airtex Water Pump AW7141"],
    ["ALL CLIMATE 20W-50 SL", "2024_01_valvoline-ALL-CLIMATE.png", "ALL CLIMATE 20W-50 SL"],
  ])("%s", (title, file, name) => {
    expect(part(title, file)).toBe(name);
    // Titles are cleaned again on every run.
    expect(part(name, file)).toBe(name);
  });
  it("does not show a stand-in price", () => {
    expect(tidy({ s: "eyewa", u: "x", t: "Spectus BLEND", p: 1, k: 1 })?.p).toBeNull();
    expect(tidy({ s: "eyewa", u: "x", t: "30Sundays PHOENIX", p: 20, k: 1 })?.p).toBe(20);
  });
});

it("reads Aiwibi's prices as dinars", () => expect(tidy({ s: "aiwibi", u: "https://aiwibi.bh/products/x", t: "Diapers, 48 Pcs", p: 4.9, cur: "SAR", i: null, c: "", k: 1, at: 1 } as unknown as Parameters<typeof tidy>[0])?.cur).toBeUndefined());
