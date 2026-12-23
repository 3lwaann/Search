import { describe, expect, it } from "vitest";
import { carName, tidy, tidyTitle } from "../tidy";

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
