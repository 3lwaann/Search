import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/Card";
import { Results } from "@/components/Results";
import { SearchBox } from "@/components/SearchBox";
import { StoreLinks } from "@/components/StoreLinks";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { payload, readFilters, readQuery, toLink } from "@/lib/server/query";
import { STORES } from "@/lib/stores";

export const metadata: Metadata = { title: "Used items" };

export default async function UsedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const q = readQuery(p);
  if (q) {
    const filters = readFilters(p, "used");
    return (
      <Results key={`${q} ${JSON.stringify(filters)}`} data={payload(q, filters)} base="used"><SearchBox key={q} initial={q} to="/used" used /></Results>
    );
  }

  const { t } = await getLang();
  const h = home();
  const markets = STORES.filter((s) => s.kind !== "new" && s.access === "link").map((s) => toLink(s, s.home));
  return (
    <div className="wrap">
      <section className="hero small">
        <h1>{t("usedTitle")}</h1>
        <SearchBox to="/used" used big />
      </section>
      {h.brands.length > 0 && (
        <nav className="refine brands" aria-label={t("brands")}>
          {h.brands.slice(0, 12).map((b) => (<Link key={b.name} href={`/used?q=${encodeURIComponent(b.name)}`} prefetch={false}>{b.name}</Link>))}
        </nav>
      )}
      <section aria-label={t("latest")}><ul className="cards cars">{h.cars.slice(0, 9).map((x) => (<Card key={x.id} hit={x} />))}</ul></section>
      {h.used.length > 0 && (<section aria-label={t("usedPhones")}><ul className="cards">{h.used.slice(0, 20).map((x) => (<Card key={x.id} hit={x} />))}</ul></section>)}
      <section aria-label={t("usedMarkets")}><StoreLinks links={markets} q="" /></section>
    </div>
  );
}
