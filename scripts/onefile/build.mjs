// Packs the whole site and every price into one page that opens without a server: npm run onefile
import { build } from "esbuild";
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createGunzip, gzipSync } from "node:zlib";

const here = import.meta.dirname;
const root = join(here, "../..");
const swap = (name) => join(here, "swap", name);

// Things only a server has, and what stands in for them.
const SWAPS = {
  "server-only": swap("empty.ts"),
  "node:fs": swap("node.ts"),
  "node:path": swap("node.ts"),
  "node:zlib": swap("node.ts"),
  "next/form": swap("form.tsx"),
  "next/link": swap("link.tsx"),
  "next/navigation": swap("navigation.ts"),
  "tesseract.js": swap("tesseract.ts"),
  "@/lib/server/lang": swap("lang.ts"),
  "@/lib/server/limit": swap("limit.ts"),
  "@/lib/server/live": swap("live.ts"),
  "./file": swap("node.ts"),
  "./live": swap("live.ts"),
  "./ebay": swap("live.ts"),
};

const out = await build({
  entryPoints: [join(here, "app.tsx")],
  bundle: true,
  minify: true,
  write: false,
  outdir: "out",
  format: "iife",
  target: "es2022",
  jsx: "automatic",
  charset: "utf8",
  banner: { js: 'var process={env:{},cwd:()=>""};' },
  tsconfig: join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".woff2": "dataurl" },
  logOverride: { "ignored-bare-import": "silent" },
  plugins: [{
    name: "swap",
    setup(b) {
      b.onResolve({ filter: /.*/ }, (a) => (SWAPS[a.path] && !a.importer.startsWith(join(here, "swap")) ? { path: SWAPS[a.path] } : undefined));
    },
  }],
});
const js = out.outputFiles.find((f) => f.path.endsWith(".js")).text;
const css = out.outputFiles.find((f) => f.path.endsWith(".css")).text;

// Only items with a price. The others need a server that reads the shop's page when you search.
// The thousands of shops abroad stay out: with them the page is too big for a phone to open.
const abroad = new Set(JSON.parse(readFileSync(join(root, "src/lib/more-shops.json"), "utf8")).filter((x) => x[4] !== "BH").map((x) => x[0]));
const rows = [];
let line = "";
const keep = (l) => {
  const r = l && JSON.parse(l);
  if (r && r.p !== null && !abroad.has(r.s)) rows.push(l);
};
// Read piece by piece: the whole text is longer than one string can be.
for await (const part of createReadStream(join(root, "data/catalog.jsonl.gz")).pipe(createGunzip()).setEncoding("utf8")) {
  const lines = (line + part).split("\n");
  line = lines.pop();
  lines.forEach(keep);
}
keep(line);
const ocr = (f) => readFileSync(join(root, "public/ocr", f));
const files = {
  prices: gzipSync(rows.join("\n"), { level: 9 }),
  "ocr-core": gzipSync(ocr("tesseract-core-simd-lstm.wasm.js"), { level: 9 }),
  "ocr-worker": gzipSync(ocr("worker.min.js"), { level: 9 }),
  "ocr-eng": ocr("eng.traineddata.gz"),
  "ocr-ara": ocr("ara.traineddata.gz"),
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Sadaf, Bahrain price search</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="data:image/svg+xml;base64,${readFileSync(join(root, "public/icon.svg")).toString("base64")}">
<style>${css.replace(/<\/style/g, "<\\/style")}
.opening { min-height: 100vh; min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 24px; background: var(--page); color: var(--soft); text-align: center; padding: 24px; }
.opening svg { width: 72px; animation: show 0.6s both; }
/* Sharing sends a web address, and a file has none. */
.total .share { display: none; }
</style>
</head>
<body>
<div id="app"><div class="opening">${readFileSync(join(root, "public/icon.svg"), "utf8")}<p id="opening">Opening ${rows.length.toLocaleString("en-US")} prices</p></div></div>
${Object.entries(files).map(([id, b]) => `<script type="text/plain" id="${id}">${b.toString("base64")}</script>`).join("\n")}
<script>${js.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>
`;
mkdirSync(join(root, "out"), { recursive: true });
writeFileSync(join(root, "out/sadaf.html"), html);
console.log(`out/sadaf.html: ${rows.length} prices, ${(html.length / 1e6).toFixed(1)} MB`);
