// The page's own code against the Python original, on real photos.
import { readFileSync } from "node:fs";
import { openEye } from "../../src/lib/see";
import { THINGS } from "../../src/lib/things";
const file = readFileSync("public/see/things.bin"); const eye = await openEye(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, "public/see/");
const raw = readFileSync(process.argv[2]); const n = raw.length / (224 * 224 * 4 * 2); const names = readFileSync(process.argv[2] + ".txt", "utf8").split("\n"); let same = 0; let t = 0;
for (let i = 0; i < n; i++) { const at = (j: number) => new Uint8ClampedArray(raw.buffer, raw.byteOffset + (i * 2 + j) * 224 * 224 * 4, 224 * 224 * 4); const t0 = performance.now(); const r = await eye([at(0), at(1)]); t += performance.now() - t0; const [want, truth] = names[i].split("\t"); const got = r[0] ? THINGS[r[0].k][0] : "-"; if (got === want || got === "-") same++; if (i < 12 || (got !== want && got !== "-")) console.log(truth, "| python", want, "| page", r.map((s) => `${THINGS[s.k][0]} ${s.sure.toFixed(2)}`).join(", ")); }
console.log(same, "of", n, "same,", Math.round(t / n), "ms each");
