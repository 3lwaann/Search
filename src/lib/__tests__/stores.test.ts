import { describe, expect, it } from "vitest";
import { STORES } from "../stores";

describe("the store list", () => {
  it("has ids that work in a link and are never used twice", () => {
    for (const s of STORES) expect(s.id).toMatch(/^[a-z0-9]+$/);
    expect(new Set(STORES.map((s) => s.id)).size).toBe(STORES.length);
  });

  it("names every address once", () => {
    const hosts = STORES.map((s) => new URL(s.home).hostname.replace(/^www\./, ""));
    expect(hosts.filter((h, i) => hosts.indexOf(h) !== i)).toEqual([]);
    expect(new Set(STORES.map((s) => s.name)).size).toBe(STORES.length);
  });

  it("covers more than 500 stores", () => expect(STORES.length).toBeGreaterThan(500));
});
