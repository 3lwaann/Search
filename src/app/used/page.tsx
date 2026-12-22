import type { Metadata } from "next";
import Link from "next/link";
import { Tile } from "@/components/HitRow";
import { Results } from "@/components/Results";
import { SearchBox } from "@/components/SearchBox";
import { StoreLinks } from "@/components/StoreLinks";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { payload, readFilters, readQuery } from "@/lib/server/query";
import { STORES } from "@/lib/stores";

export const metadata: Metadata = { title: "Used items" };

export default async function UsedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const q = readQuery(p);
  if (q) {
    const filters = readFilters(p, "used");
    return (
      <div className="wrap page">
        <SearchBox key={q} initial={q} to="/used" used />
        <Results key={`${q} ${JSON.stringify(filters)}`} data={payload(q, filters)} base="used" />
      </div>
    );
  }

  const { t } = await getLang();
  const h = home();
  const sites = STORES.filter((s) => s.kind !== "new" && s.access !== "link").length;
  const markets = STORES.filter((s) => s.kind !== "new" && s.access === "link").map((s) => ({ id: s.id, url: s.home }));
  return (
    <div className="wrap page">
      <div className="intro">
        <h1>{t("usedTitle")}</h1>
        <p>{t("usedText", { n: h.usedCount.toLocaleString("en-US"), s: sites })}</p>
      </div>
      <SearchBox to="/used" used />
      {h.brands.length > 0 && (
        <section className="block">
          <h2>{t("brands")}</h2>
          <ul className="brands">{h.brands.map((b) => (<li key={b.name}><Link href={`/used?q=${encodeURIComponent(b.name)}`}>{b.name}<span>{b.n}</span></Link></li>))}</ul>
        </section>
      )}
      <section className="block"><div className="head"><h2>{t("latest")}</h2></div><div className="tiles cars">{h.cars.map((x) => (<Tile key={x.id} hit={x} />))}</div></section>
      {h.used.length > 0 && (<section className="block"><div className="head"><h2>{t("usedPhones")}</h2></div><div className="tiles">{h.used.map((x) => (<Tile key={x.id} hit={x} />))}</div></section>)}
      <section className="also"><h2>{t("usedMarkets")}</h2><p>{t("usedMarketsText")}</p><StoreLinks links={markets} q="" /></section>
    </div>
  );
}
