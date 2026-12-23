import { readFileSync } from "node:fs";
import { getIndex, search, full } from "../../src/lib/server/catalog";
const ix = getIndex(); const n = (r: ReturnType<typeof search>) => r.places.bahrain + r.places.gulf + r.places.world;
for (const line of readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean)) {
  const [en, ar] = line.split("|"); const a = search(ix, en, { region: "home", condition: "all" }); const b = search(ix, ar, { region: "home", condition: "all" });
  const A = n(a), B = n(b); const flag = B < A * 0.6 || B > A * 1.7 || b.corrected || b.ignored.length || A < 4 ? "  <<<" : "";
  const h = a.hits.find((x) => x.inStock); const t = b.hits.find((x) => x.inStock);
  if (flag || process.argv[3]) console.log(`${en} ${A} | ${ar} ${B}${b.corrected ? " =" + b.corrected : ""}${b.ignored.length ? " -" + b.ignored : ""} | ${h ? `${h.price} ${full(ix, h).title.slice(0, 40)}` : "none"} | ${t ? `${t.price} ${full(ix, t).title.slice(0, 40)}` : "none"}`);
}
