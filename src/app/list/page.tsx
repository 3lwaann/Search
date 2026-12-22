import type { Metadata } from "next";
import { ListSearch } from "@/components/ListSearch";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Search a list" };

export default async function ListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t } = await getLang();
  const items = (await searchParams).items;
  const initial = (Array.isArray(items) ? items[0] : (items ?? "")).slice(0, 2000);
  return (
    <>
      <section className="velvet"><div className="wrap"><div className="intro"><h1>{t("listTitle")}</h1><p>{t("listText")}</p></div></div></section>
      <div className="wrap body"><ListSearch initial={initial} /></div>
    </>
  );
}
