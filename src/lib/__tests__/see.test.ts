import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { layers, likely } from "../see";
import { THINGS } from "../things";

describe("the model file", () => {
  it("holds exactly the layers and things the code reads", () => {
    const list = layers();
    const channels = [...list.map((l) => (l.each ? l.shape[2] : l.shape[3])), THINGS.length];
    const weights = list.reduce((n, l) => n + l.shape.reduce((a, b) => a * b, 1), 0) + 1280 * THINGS.length;
    expect(existsSync("public/see/things.bin")).toBe(true);
    expect(readFileSync("public/see/things.bin").length).toBe(channels.reduce((a, b) => a + b, 0) * 8 + weights);
  });
  it("names every thing once", () => {
    expect(new Set(THINGS.map((x) => x[0])).size).toBe(THINGS.length);
    expect(new Set(THINGS.map((x) => x[1])).size).toBe(THINGS.length);
  });
});

describe("likely", () => {
  it("says nothing when nothing stands out", () => expect(likely([{ k: 0, sure: 0.2 }, { k: 1, sure: 0.18 }])).toEqual([]));
  it("gives at most three, the likeliest first", () =>
    expect(likely([{ k: 0, sure: 0.13 }, { k: 1, sure: 0.4 }, { k: 2, sure: 0.2 }, { k: 3, sure: 0.14 }, { k: 4, sure: 0.02 }]).map((s) => s.k)).toEqual([1, 2, 3]));
});
