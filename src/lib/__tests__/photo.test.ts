import { describe, expect, it } from "vitest";
import { GRID, inSquare, measure } from "../photo";

/** A photo of `back` with a rectangle of `thing` from (x, y), w by h pixels. */
function photo(back: number[], thing: number[], x: number, y: number, w: number, h: number) {
  const d = new Uint8ClampedArray(GRID * GRID * 4);
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) d.set([...(i >= x && i < x + w && j >= y && j < y + h ? thing : back), 255], (j * GRID + i) * 4);
  return d;
}

describe("measure", () => {
  it("finds a product on white", () => expect(measure(photo([255, 255, 255], [20, 20, 20], 12, 6, 24, 36))).toEqual({ edge: "", box: [0.25, 0.125, 0.5, 0.75] }));
  it("finds a pale product on white", () => expect(measure(photo([255, 255, 255], [246, 246, 246], 12, 12, 24, 24)).box).toEqual([0.25, 0.25, 0.5, 0.5]));
  it("treats a pale studio wall as white", () => expect(measure(photo([242, 241, 245], [90, 60, 40], 12, 12, 24, 24))).toEqual({ edge: "", box: [0.25, 0.25, 0.5, 0.5] }));
  it("keeps the colour of the wall", () => expect(measure(photo([236, 226, 215], [90, 60, 40], 12, 12, 24, 24))).toEqual({ edge: "rgb(236 226 215)", box: [0.25, 0.25, 0.5, 0.5] }));
  it("leaves a product at the edge alone", () => expect(measure(photo([255, 255, 255], [20, 20, 20], 0, 12, 24, 24))).toEqual({ edge: "" }));
  it("sees a picture that runs to the edge", () => expect(measure(photo([30, 80, 40], [200, 180, 40], 0, 0, 30, 48))).toEqual({ edge: "full" }));
  it("finds nothing in an empty photo", () => expect(measure(photo([255, 255, 255], [255, 255, 255], 0, 0, 1, 1))).toEqual({ edge: "" }));
});

it("moves the box into a square", () => {
  expect(inSquare([0, 0, 1, 1], 2)).toEqual([0, 0.25, 1, 0.5]);
  expect(inSquare([0.5, 0.5, 0.5, 0.5], 0.5)).toEqual([0.5, 0.5, 0.25, 0.5]);
});
