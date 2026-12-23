import { describe, expect, it } from "vitest";
import { LEGAL } from "../legal";

describe("policy pages", () => {
  it("say the same things in both languages", () => {
    const shape = (l: "en" | "ar") => Object.entries(LEGAL[l]).map(([k, d]) => [k, d.parts.map((p) => [p.id, p.text.length])]);
    expect(shape("ar")).toEqual(shape("en"));
  });
});
