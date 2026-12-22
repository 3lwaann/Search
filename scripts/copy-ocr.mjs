// Puts the text reader's files in public/ocr, so scanning works without any outside service.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/ocr", { recursive: true });
const files = [
  ["node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  ...["lstm", "simd-lstm", "relaxedsimd-lstm"].map((k) => [`node_modules/tesseract.js-core/tesseract-core-${k}.wasm.js`, `tesseract-core-${k}.wasm.js`]),
  ...["eng", "ara"].map((l) => [`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${l}.traineddata.gz`]),
];
for (const [from, to] of files) copyFileSync(from, `public/ocr/${to}`);
