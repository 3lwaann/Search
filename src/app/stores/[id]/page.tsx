import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tile } from "@/components/HitRow";
import { full, getIndex, ofStore, search } from "@/lib/server/catalog";
import { getLang } from "@/lib/server/lang";
import { readQuery } from "@/lib/server/query";
import { STORE } from "@/lib/stores";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const PER_PAGE = 48;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: STORE.get((await params).id)?.name };
}

export default async function StorePage({ params, searchParams }: Props) {
  const { id } = await params;
  const store = STORE.get(id);
  if (!store || store.access === "link") notFound();
  const p = await searchParams;
  const q = readQuery(p);
  const { lang, t } = await getLang();
  const ix = getIndex();
  const all = q ? search(ix, q, { condition: "all", stores: [id] }).hits : ofStore(ix, id);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(p.page)) || 1));
  const to = (n: number) => `/stores/${id}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <div className="wrap page">
      <div className="intro">
        <h1><bdi>{store.name}</bdi></h1>
        <p>{lang === "ar" ? store.sellsAr : store.sells}</p>
      </div>
      <div className="store-bar">
        <Form action={`/stores/${id}`} className="field store-find">
          <label><span>{t("inStore", { store: store.name })}</span><input type="search" name="q" key={q} defaultValue={q} autoComplete="off" enterKeyHint="search" /></label>
          <button type="submit" className="btn">{t("searchButton")}</button>
        </Form>
        <a className="btn ghost" href={store.home} target="_blank" rel="noopener noreferrer">{t("open")}</a>
      </div>
      {all.length > 0 ? (
        <>
          <p className="store-count">{t("products", { n: all.length.toLocaleString("en-US") })}</p>
          <div className="tiles">{all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((h) => (<Tile key={h.i} hit={full(ix, h)} shop={false} />))}</div>
        </>
      ) : (
        <p className="store-count">{q ? t("notInStore", { q }) : t("nothingHere")}</p>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label={t("pages")}>
          {page > 1 ? <Link className="btn ghost" href={to(page - 1)}>{t("previous")}</Link> : <span />}
          <p>{t("pageOf", { n: page.toLocaleString("en-US"), all: pages.toLocaleString("en-US") })}</p>
          {page < pages ? <Link className="btn ghost" href={to(page + 1)}>{t("next")}</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
