import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Results } from "@/components/Results";
import { SearchBox } from "@/components/SearchBox";
import { payload, readFilters, readQuery } from "@/lib/server/query";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: readQuery(await searchParams), robots: { index: false } };
}

export default async function SearchPage({ searchParams }: Props) {
  const p = await searchParams;
  const q = readQuery(p);
  if (!q) redirect("/");
  const filters = readFilters(p);
  const data = payload(q, filters);
  return (
    <div className="wrap page">
      <SearchBox key={q} initial={q} />
      <Results key={`${q} ${JSON.stringify(filters)}`} data={data} base="new" />
    </div>
  );
}
