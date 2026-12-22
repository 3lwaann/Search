import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { SearchIcon } from "@/components/Icons";
import { Pager, pageOf } from "@/components/Pager";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { readQuery } from "@/lib/server/query";
import { STORES, type Store } from "@/lib/stores";
import { normalize } from "@/lib/text";

export const metadata: Metadata = { title: "Stores" };

const PER_PAGE = 60;

export default async function StoresPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const q = readQuery(p);
  const { lang, t } = await getLang();
  const h = home();
  const words = normalize(q).split(" ").filter(Boolean);
  const fits = (s: Store) => {
    const about = normalize(`${s.name} ${s.sells} ${s.sellsAr} ${s.home}`);
    return words.every((w) => about.includes(w));
  };
  const allRead = STORES.filter((s) => h.perStore[s.id]);
  const allLinked = STORES.filter((s) => s.access === "link");
  const read = allRead.filter(fits).sort((a, b) => h.perStore[b.id].n - h.perStore[a.id].n);
  const linked = allLinked.filter(fits);
  const { page, pages } = pageOf(p.page, read.length, PER_PAGE);

  const row = (s: Store) => {
    const n = h.perStore[s.id];
    const priced = !n ? 100 : n.priced === n.n ? 100 : n.priced ? Math.max(1, Math.min(99, Math.round((n.priced / n.n) * 100))) : 0;
    const name = <b><bdi>{s.name}</bdi></b>;
    return (
      <li key={s.id}>
        {n ? <Link href={`/stores/${s.id}`} prefetch={false}>{name}</Link> : <a href={s.home} target="_blank" rel="noopener noreferrer">{name}</a>}
        <span className="what">{lang === "ar" ? s.sellsAr : s.sells}</span>
        <span className="where" data-near={s.region === "bahrain" || undefined}>{t(s.region)}</span>
        {n && <span className="num">{t("products", { n: n.n.toLocaleString("en-US") })}</span>}
        {priced < 100 && <span className="num share">{t("withPrice", { p: priced })}</span>}
      </li>
    );
  };

  return (
    <>
      <section className="velvet"><div className="wrap">
      <div className="intro">
        <h1>{t("storesTitle")}</h1>
        <p>{t("storesText", { n: h.products.toLocaleString("en-US"), s: allRead.length.toLocaleString("en-US"), l: allLinked.length })}</p>
      </div>
      <div className="store-bar">
        <Form action="/stores" className="box store-find" role="search">
          <input type="search" name="q" key={q} defaultValue={q} aria-label={t("findStore")} placeholder={t("findStore")} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn"><SearchIcon /><span>{t("searchButton")}</span></button>
        </Form>
      </div>
      </div></section>
      <div className="wrap body">
      {!read.length && !linked.length && <p className="store-count">{t("noStore")}</p>}
      {read.length > 0 && (
        <section className="block">
          <h2>{t("readStores")}</h2>
          <ul className="store-table">{read.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(row)}</ul>
          <Pager page={page} pages={pages} t={t} to={(n) => `/stores?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`} />
        </section>
      )}
      {linked.length > 0 && page === pages && (<section className="block"><h2>{t("linkStores")}</h2><ul className="store-table short">{linked.map(row)}</ul></section>)}
      </div>
    </>
  );
}
