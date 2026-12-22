import type { Metadata } from "next";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { STORES, type Store } from "@/lib/stores";

export const metadata: Metadata = { title: "Stores" };

export default async function StoresPage() {
  const { lang, t } = await getLang();
  const h = home();
  const read = STORES.filter((s) => h.perStore[s.id]).sort((a, b) => h.perStore[b.id].n - h.perStore[a.id].n);
  const linked = STORES.filter((s) => s.access === "link");
  const row = (s: Store) => {
    const n = h.perStore[s.id];
    return (
      <li key={s.id}>
        <a href={s.home} target="_blank" rel="noopener noreferrer"><b>{s.name}</b></a>
        <span>{lang === "ar" ? s.sellsAr : s.sells}</span>
        <span>{t(s.region)}</span>
        {n && <span className="num">{t("products", { n: n.n.toLocaleString("en-US") })}</span>}
        {n && <span className="num">{t("withPrice", { p: n.priced && n.priced < n.n ? Math.max(1, Math.min(99, Math.round((n.priced / n.n) * 100))) : n.priced ? 100 : 0 })}</span>}
      </li>
    );
  };
  return (
    <div className="wrap page">
      <div className="intro">
        <h1>{t("storesTitle")}</h1>
        <p>{t("storesText", { n: h.products.toLocaleString("en-US"), s: read.length, l: linked.length })}</p>
      </div>
      <section className="block"><h2>{t("readStores")}</h2><ul className="store-table">{read.map(row)}</ul></section>
      <section className="block"><h2>{t("linkStores")}</h2><ul className="store-table short">{linked.map(row)}</ul></section>
    </div>
  );
}
