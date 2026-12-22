import type { Metadata } from "next";
import { StoreTable, type StoreLine } from "@/components/StoreTable";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { STORES, type Store } from "@/lib/stores";

export const metadata: Metadata = { title: "Stores" };

export default async function StoresPage() {
  const { lang, t } = await getLang();
  const h = home();
  const line = (s: Store): StoreLine => {
    const n = h.perStore[s.id];
    return {
      id: s.id,
      name: s.name,
      home: s.home,
      sells: lang === "ar" ? s.sellsAr : s.sells,
      region: s.region,
      ...(n ? { products: n.n, priced: n.priced === n.n ? 100 : n.priced ? Math.max(1, Math.min(99, Math.round((n.priced / n.n) * 100))) : 0 } : {}),
      words: `${s.name} ${s.sells} ${s.sellsAr}`.toLowerCase(),
    };
  };
  const read = STORES.filter((s) => h.perStore[s.id]).sort((a, b) => h.perStore[b.id].n - h.perStore[a.id].n).map(line);
  const linked = STORES.filter((s) => s.access === "link").map(line);
  return (
    <div className="wrap page">
      <div className="intro">
        <h1>{t("storesTitle")}</h1>
        <p>{t("storesText", { n: h.products.toLocaleString("en-US"), s: read.length, l: linked.length })}</p>
      </div>
      <StoreTable read={read} linked={linked} />
    </div>
  );
}
