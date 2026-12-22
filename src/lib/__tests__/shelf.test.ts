import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { byStore, inMemory, isPacked, openPacked, pack } from "../server/shelf";
import type { Row } from "../types";

// Enough rows for several blocks, with every kind of field.
const rows: Row[] = byStore(Array.from({ length: 300 }, (_, i) => ({
  s: ["extra", "bahcar", "asas"][i % 3],
  u: `https://shop.example/${i}`,
  t: i % 5 ? `Red shoes size ${i % 40} قهوة` : `Blue car ${i}`,
  p: i % 7 ? i + 0.125 : null,
  ...(i % 3 === 2 ? { cur: "SAR" } : {}),
  ...(i % 5 ? {} : { c: "car", x: 1 as const }),
  ...(i % 4 ? {} : { k: 0 as const }),
  ...(i === 77 ? { g: "6291041500213" } : {}),
})));
const dir = mkdtempSync(join(tmpdir(), "index-"));
afterAll(() => rmSync(dir, { recursive: true }));

describe("the index on disk", () => {
  it("answers the same as the one in memory", () => {
    expect(isPacked(dir)).toBe(false);
    pack(dir, rows, "v1", { products: 300 });
    expect(isPacked(dir)).toBe(true);
    const disk = openPacked(dir);
    const mem = inMemory(rows);
    expect(disk.vocab).toEqual(mem.vocab);
    for (const w of [...mem.vocab, "missing", ""]) {
      expect(disk.count(w)).toBe(mem.count(w));
      expect([...Array.from(disk.post(w))]).toEqual([...Array.from(mem.post(w))]);
    }
    for (let i = 0; i < rows.length; i++) {
      for (const f of ["row", "words", "store", "price", "used", "inStock", "car"] as const) expect(disk[f](i)).toEqual(mem[f](i));
      expect(disk.byUrl(rows[i].u)).toBe(i);
    }
    for (const s of ["asas", "bahcar", "extra", "nobody"]) expect(disk.range(s)).toEqual(mem.range(s));
    expect(disk.byCode("6291041500213")).toBe(mem.byCode("6291041500213"));
    expect(disk.byCode("1")).toBeUndefined();
    expect(disk.byUrl("https://shop.example/none")).toBeUndefined();
    expect(disk.facts).toEqual({ products: 300 });
  });

  it("keeps a price that was read again", () => {
    const disk = openPacked(dir);
    const row = { ...disk.row(5), p: 1.5, cur: undefined, k: 0 as const };
    disk.changed(5, row);
    expect([disk.price(5), disk.inStock(5), disk.row(5).p]).toEqual([1.5, false, 1.5]);
  });
});
