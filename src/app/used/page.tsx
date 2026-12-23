import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/Card";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/Price";
import { Results } from "@/components/Results";
import { SearchBox } from "@/components/SearchBox";
import { Shelf } from "@/components/Shelf";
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
      <Results data={payload(q, filters)} base="used"><SearchBox initial={q} to="/used" used /></Results>
    );
  }

  const { lang, t } = await getLang();
  const h = home();
  const markets = STORES.filter((s) => s.kind !== "new" && s.access === "link").map((s) => toLink(s, s.home));
  return (
    <div className="wrap">
      <section className="hero small">
        <h1>{t("usedTitle")}</h1>
        <SearchBox to="/used" used big hints={lang === "ar" ? ["لاندكروزر 2019", "ايفون 13", "بلايستيشن 5", "ماك بوك", "كامري"] : ["Land Cruiser 2019", "iPhone 13", "PS5", "MacBook", "BMW X5"]} />
      </section>
      <nav aria-label={t("kinds")}>
        <ul className="cards four">
          {h.usedKinds.map((k) => (
            <li key={k.q} className="card">
              <Link href={`/used?q=${encodeURIComponent(k.q)}`} prefetch={false}>
                <Photo src={k.src} eager />
                <span className="card-price">{lang === "ar" ? k.ar : k.en}</span>
                <span className="card-title">{t("from")} <Price value={k.price} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {h.brands.length > 0 && (
        <nav className="refine brands" aria-label={t("brands")}>
          {h.brands.slice(0, 12).map((b) => (<Link key={b.name} href={`/used?q=${encodeURIComponent(b.name)}`} prefetch={false}>{b.name}</Link>))}
        </nav>
      )}
      <Shelf className="cars" label={t("latest")}>{h.cars.slice(0, 14).map((x) => (<Card key={x.id} hit={x} tag={false} />))}</Shelf>
      {h.used.length > 0 && (<section aria-label={t("usedPhones")}><ul className="cards">{h.used.slice(0, 20).map((x) => (<Card key={x.id} hit={x} tag={false} />))}</ul></section>)}
      <section aria-label={t("usedMarkets")}><StoreLinks links={markets} /></section>
    </div>
  );
}
