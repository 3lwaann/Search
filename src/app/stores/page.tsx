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
  const read = STORES.filter((s) => h.perStore[s.id] && fits(s)).sort((a, b) => h.perStore[b.id].n - h.perStore[a.id].n);
  const linked = STORES.filter((s) => s.access === "link" && fits(s));
  const { page, pages } = pageOf(p.page, read.length, PER_PAGE);

  const row = (s: Store) => {
    const inside = <><b><bdi>{s.name}</bdi></b><span>{lang === "ar" ? s.sellsAr : s.sells}</span></>;
    return (
      <li key={s.id}>
        {h.perStore[s.id] ? <Link href={`/stores/${s.id}`} prefetch={false}>{inside}</Link> : <a href={s.home} target="_blank" rel="noopener noreferrer">{inside}</a>}
      </li>
    );
  };

  return (
    <div className="wrap">
      <section className="hero small">
        <h1>{t("storesTitle")}</h1>
        <Form action="/stores" className="box big" role="search">
          <input type="search" name="q" key={q} defaultValue={q} aria-label={t("findStore")} placeholder={t("findStore")} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn go" aria-label={t("searchButton")}><SearchIcon /></button>
        </Form>
      </section>
      {!read.length && !linked.length && <p className="nothing">{t("noStore")}</p>}
      <ul className="links">
        {read.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(row)}
        {page === pages && linked.map(row)}
      </ul>
      <Pager page={page} pages={pages} t={t} to={(n) => `/stores?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`} />
    </div>
  );
}
