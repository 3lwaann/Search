import { expect, it } from "vitest";
import { lines } from "../lines";

it.each([
  ["milk\nbread", ["milk", "bread"]],
  ["milk, bread، eggs; rice", ["milk", "bread", "eggs", "rice"]],
  ["1. milk\n2) bread\n- eggs\n• rice", ["milk", "bread", "eggs", "rice"]],
  ["2 milk\n2x bread", ["milk", "bread"]],
  ["55 inch tv\n7up\n5 kg rice\n3 door wardrobe", ["55 inch tv", "7up", "5 kg rice", "3 door wardrobe"]],
  ["1,5 ton ac", ["1,5 ton ac"]],
  ["milk\n\nmilk", ["milk"]],
])("reads %j", (text, want) => expect(lines(text)).toEqual(want));
