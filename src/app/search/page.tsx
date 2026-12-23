import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Results } from "@/components/Results";
import { SearchBox } from "@/components/SearchBox";
import { getIndex, usualCondition } from "@/lib/server/catalog";
import { payload, readFilters, readQuery } from "@/lib/server/query";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: readQuery(await searchParams), robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const p = await searchParams;
  const q = readQuery(p);
  if (!q) redirect("/");
  const usual = usualCondition(getIndex(), q);
  const filters = readFilters(p, usual);
  const data = payload(q, filters);
  return (
    <Results data={data} base={usual}><SearchBox initial={q} /></Results>
  );
}
