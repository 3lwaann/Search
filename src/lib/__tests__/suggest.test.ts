import { describe, expect, it } from "vitest";
import { buildIndex, glance, suggest, usualCondition } from "../server/catalog";
import { complete, phrases, type Phrase } from "../server/phrases";
import type { Row } from "../types";

const list: Phrase[] = [["iPhone 17 Pro Max", 100], ["iPhone 17", 99], ["iPhone case", 80], ["PlayStation 5", 90], ["Air fryer", 70], ["Air conditioner", 60], ["Hair dryer", 50], ["Headphones", 40], ["ايفون 17", 99], ["غسالة", 60], ["غسالة صحون", 50]];
const names = (q: string) => complete(list, q, 7).map(([t]) => t);

describe("suggestions", () => {
  it("goes on from what was typed, the most common first", () => {
    expect(names("iph")).toEqual(["iPhone 17 Pro Max", "iPhone 17", "iPhone case"]);
    expect(names("air f")).toEqual(["Air fryer"]);
    expect(names("dryer")).toEqual(["Hair dryer"]);
    expect(names("case iph")).toEqual(["iPhone case"]);
  });
  it("does not mind spaces", () => {
    expect(names("play sta")).toEqual(["PlayStation 5"]);
    expect(names("airfr")).toEqual(["Air fryer"]);
    expect(names("iphone17p")).toEqual(["iPhone 17 Pro Max"]);
  });
  it("sees through typing mistakes", () => {
    expect(names("headfon")).toEqual(["Headphones"]);
    expect(names("iphnoe")[0]).toBe("iPhone 17 Pro Max");
    expect(names("zzzz")).toEqual([]);
  });
  it("knows Arabic in either spelling", () => {
    expect(names("آيف")).toEqual(["ايفون 17"]);
    expect(names("غساله")).toEqual(["غسالة", "غسالة صحون"]);
  });

  const row = (t: string, i: number, more: Partial<Row> = {}): Row => ({ s: ["extra", "ishop", "kewalram", "decathlon", "computia", "danube"][i % 6], u: `https://a.example/${i}`, t, p: 100 + i, k: 1, at: 1, ...more });
  it("offers names that several shops here use", () => {
    const rows = Array.from({ length: 12 }, (_, i) => row(`Makita Impact Drill ${i + 100}W`, i));
    const found = phrases(rows).map(([t]) => t);
    expect(found).toContain("makita impact drill");
    expect(phrases(rows.map((r) => ({ ...r, s: "extra" }))).map(([t]) => t)).not.toContain("makita impact drill");
  });
  it("falls back to the names of products", () => {
    const ix = buildIndex([row("Zyxel Nebula Router AX1800", 0, { s: "extra" })]);
    expect(suggest(ix, "zyxe").map(([t]) => t).join()).toContain("zyxel nebula router");
  });
  it("answers a whole search, spelled right and with its price", () => {
    const ix = buildIndex([...Array.from({ length: 40 }, (_, i) => row(`Apple iPhone 1${i % 5} Case ${i}`, i, { p: 3 })), row("Apple iPhone 17 Pro Max 256GB Silver", 50, { p: 460 }), row("Apple iPhone 17 Pro Max 256GB", 51, { p: 450 })]);
    expect(suggest(ix, "ophone 17 pro max 256 gb")[0].slice(0, 3)).toEqual(["iphone 17 pro max 256gb", 2, 450]);
  });
  it("shows the lowest price", () => {
    const ix = buildIndex([row("Zyxel Nebula Router", 0, { s: "extra", p: 40 }), row("Zyxel Nebula Router", 1, { s: "extra", p: 30 })]);
    expect(glance(ix, "zyxel router").price).toBe(30);
  });
  it("opens the name of a car on used cars", () => {
    const cars = Array.from({ length: 6 }, (_, i) => row(`Toyota Camry 201${i}`, i, { s: "bahcar", x: 1, c: "car", p: 3000 + i * 100 }));
    const ix = buildIndex([...cars, row("Toy Camry Model", 9, { s: "extra" })]);
    expect(["used", "all"]).toContain(usualCondition(ix, "camry"));
    expect(usualCondition(ix, "router")).toBe("new");
  });
});
