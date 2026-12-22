import type { Metadata } from "next";
import Form from "next/form";
import { notFound } from "next/navigation";
import { Tile } from "@/components/HitRow";
import { SearchIcon } from "@/components/Icons";
import { Pager, pageOf } from "@/components/Pager";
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
  const { page, pages } = pageOf(p.page, all.length, PER_PAGE);
  return (
    <>
      <section className="velvet"><div className="wrap">
      <div className="intro">
        <h1><bdi>{store.name}</bdi></h1>
        <p>{lang === "ar" ? store.sellsAr : store.sells}</p>
      </div>
      <div className="store-bar">
        <Form action={`/stores/${id}`} className="box store-find" role="search">
          <input type="search" name="q" key={q} defaultValue={q} aria-label={t("inStore", { store: store.name })} placeholder={t("inStore", { store: store.name })} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn"><SearchIcon /><span>{t("searchButton")}</span></button>
        </Form>
        <a className="btn ghost" href={store.home} target="_blank" rel="noopener noreferrer">{t("open")}</a>
      </div>
      </div></section>
      <div className="wrap body">
      {all.length > 0 ? (
        <>
          <p className="store-count">{t("products", { n: all.length.toLocaleString("en-US") })}</p>
          <div className="tiles">{all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((h) => (<Tile key={h.i} hit={full(ix, h)} shop={false} />))}</div>
        </>
      ) : (
        <p className="store-count">{q ? t("notInStore", { q }) : t("nothingHere")}</p>
      )}
      <Pager page={page} pages={pages} t={t} to={(n) => `/stores/${id}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`} />
      </div>
    </>
  );
}
