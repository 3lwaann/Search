import { describe, expect, it } from "vitest";
import { label } from "../label";

const row = (s: string, t: string, c: string | undefined, u = "https://example.com/p") => ({ s, t, c, u });

describe("label", () => {
  it.each([
    [row("hydraprowll", "ZVT32030", "HYDRAPRO SEALS AND O RINGS"), "ZVT32030, seals and o rings"],
    [row("hydraprowll", "KORS 25-20TLM", "HYDRAPRO FITTINGS"), "KORS 25-20TLM, fittings"],
    [row("optica", "MIRANDA", "Rudy Project Sunglasses"), "MIRANDA, Rudy Project Sunglasses"],
    [row("extra", "Smart", "white goods freezers chest", "https://www.extra.com/en-bh/white-goods/freezers/chest/smart/p/00191670"), "Smart, chest freezers"],
    [row("extra", "Nikai", "", "https://www.extra.com/en-bh/small-appliances/food-beverage-appliances/stoves/nikai/p/00150628"), "Nikai, stoves"],
    [row("extra", "Nitho", "", "https://www.extra.com/en-bh/electronic-games/accessories/others/nitho/p/00171333"), "Nitho, accessories"],
  ])("says what a one-word name is", (r, name) => expect(label(r)).toBe(name));

  it("drops a choice that is none", () => {
    expect(label(row("paribh", "Buttoned Sofa, None", "Sofa"))).toBe("Buttoned Sofa");
    expect(label(row("decathlon", "Mini Football Sunny 300 Size 1, 1, Default", "Ball"))).toBe("Mini Football Sunny 300 Size 1, 1");
  });

  it("leaves names alone when the category adds nothing", () => {
    expect(label(row("extra", "Samsung Galaxy S25", "mobiles"))).toBe("Samsung Galaxy S25");
    expect(label(row("extra", "iPhone 17", "mobiles"))).toBe("iPhone 17");
    expect(label(row("rivebh", "RW14", "My Store"))).toBe("RW14");
    expect(label(row("mariedesignbh", "M122", ""))).toBe("M122");
    expect(label(row("dekkanessa", "Dubai", "DEKKANESSA"))).toBe("Dubai");
  });
});
