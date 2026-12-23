import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { layers, likely, SURE } from "../see";
import { THINGS } from "../things";

describe("the model file", () => {
  it("holds exactly the layers and things the code reads", () => {
    const list = layers();
    const channels = [...list.map((l) => (l.each ? l.shape[2] : l.shape[3])), THINGS.length + 1];
    const weights = list.reduce((n, l) => n + l.shape.reduce((a, b) => a * b, 1), 0) + 1280 * (THINGS.length + 1);
    expect(existsSync("public/see/things.bin")).toBe(true);
    expect(readFileSync("public/see/things.bin").length).toBe(channels.reduce((a, b) => a + b, 0) * 8 + weights);
  });
  it("names every thing once", () => {
    expect(new Set(THINGS.map((x) => x[0])).size).toBe(THINGS.length);
    expect(new Set(THINGS.map((x) => x[1])).size).toBe(THINGS.length);
  });
});

describe("likely", () => {
  it("says nothing when nothing stands out", () => expect(likely([{ k: 0, sure: SURE - 0.01 }, { k: 1, sure: 0.18 }])).toEqual([]));
  it("stays silent when it is something else", () => expect(likely([{ k: THINGS.length, sure: 0.9 }, { k: 1, sure: 0.05 }])).toEqual([]));
  it("gives at most three, the likeliest first", () =>
    expect(likely([{ k: 0, sure: 0.13 }, { k: 1, sure: 0.52 }, { k: 2, sure: 0.17 }, { k: 3, sure: 0.14 }, { k: 4, sure: 0.02 }]).map((s) => s.k)).toEqual([1, 2, 3]));
});
