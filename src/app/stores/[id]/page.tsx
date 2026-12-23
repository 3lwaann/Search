import type { Metadata } from "next";
import Form from "next/form";
import { notFound } from "next/navigation";
import { Card } from "@/components/Card";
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
  const { t } = await getLang();
  const ix = getIndex();
  const all = q ? search(ix, q, { condition: "all", stores: [id] }).hits : ofStore(ix, id);
  const { page, pages } = pageOf(p.page, all.length, PER_PAGE);
  return (
    <div className="wrap">
      <section className="hero small">
        <h1><bdi>{store.name}</bdi></h1>
        <Form action={`/stores/${id}`} className="box big" role="search">
          <input type="search" name="q" key={q} defaultValue={q} aria-label={t("inStore", { store: store.name })} placeholder={t("inStore", { store: store.name })} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn go" aria-label={t("searchButton")}><SearchIcon /></button>
        </Form>
        <a className="btn soft" href={store.home} target="_blank" rel="noopener noreferrer">{t("open")}</a>
      </section>
      {all.length > 0 ? <ul className="cards">{all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((h) => (<Card key={h.i} hit={full(ix, h)} store={false} />))}</ul> : <p className="nothing">{q ? t("notInStore", { q }) : t("nothingHere")}</p>}
      <Pager page={page} pages={pages} t={t} to={(n) => `/stores/${id}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`} />
    </div>
  );
}
