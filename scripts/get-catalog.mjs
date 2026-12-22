// Before a build on Vercel, takes the newest catalogue from the "catalog" branch.
// When that fails, the build goes on with the copy in the repository.
import { mkdirSync, writeFileSync } from "node:fs";

const url = process.env.CATALOG_URL ?? "https://raw.githubusercontent.com/3lwaann/Search/catalog/catalog.jsonl.gz";
if (process.env.VERCEL) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`it answered ${res.status}`);
    const file = Buffer.from(await res.arrayBuffer());
    if (file.length < 500_000) throw new Error("the file is too small");
    mkdirSync("data", { recursive: true });
    writeFileSync("data/catalog.jsonl.gz", file);
    console.log(`Catalogue: ${(file.length / 1e6).toFixed(1)} MB downloaded`);
  } catch (e) {
    console.log(`Catalogue: kept the copy in the repository, ${e.message}`);
  }
}
