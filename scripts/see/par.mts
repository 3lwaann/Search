// The page's own code against the Python original, on real photos. The file comes from views.py.
import { readFileSync } from "node:fs";
import { openEye, SURE } from "../../src/lib/see";
import { THINGS } from "../../src/lib/things";
const file = readFileSync("public/see/things.bin");
const eye = await openEye(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, "public/see/");
const raw = readFileSync(process.argv[2]);
const names = readFileSync(`${process.argv[2]}.txt`, "utf8").split("\n");
const size = 224 * 224 * 4;
let same = 0, spoke = 0, right = 0, ms = 0;
for (const [i, line] of names.entries()) {
  const at = (j: number) => new Uint8ClampedArray(raw.buffer, raw.byteOffset + (i * 2 + j) * size, size);
  const start = performance.now();
  const seen = await eye([at(0), at(1)]);
  ms += performance.now() - start;
  const [name, sure, truth] = line.split("\t");
  const want = Number(sure) >= SURE ? name : "-";
  const got = seen[0] ? THINGS[seen[0].k][0] : "-";
  if (got === want) same++;
  else console.log(truth, "| python", name, sure, "| page", got, seen[0]?.sure.toFixed(3) ?? "");
  if (seen[0]) { spoke++; if (truth.split(",").includes(got)) right++; }
}
console.log(`${same} of ${names.length} the same. It spoke for ${spoke} and was right for ${right}. ${Math.round(ms / names.length)} ms each.`);
