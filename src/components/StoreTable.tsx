"use client";

import Link from "next/link";
import { useState } from "react";
import type { Region } from "@/lib/types";
import { useLang } from "./Lang";

export interface StoreLine {
  id: string;
  name: string;
  home: string;
  sells: string;
  region: Region;
  /** Missing for stores that are only linked */
  products?: number;
  /** Share of the products with a price, 0 to 100 */
  priced?: number;
  /** Everything the box above the table looks through */
  words: string;
}

const FIRST = 40;

export function StoreTable({ read, linked }: { read: StoreLine[]; linked: StoreLine[] }) {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (s: StoreLine) => words.every((w) => s.words.includes(w));
  const shown = [read.filter(fits), linked.filter(fits)];
  const cut = !all && !words.length && shown[0].length > FIRST;

  const row = (s: StoreLine) => (
    <li key={s.id}>
      {s.products ? <Link href={`/stores/${s.id}`} prefetch={false}><b><bdi>{s.name}</bdi></b></Link> : <a href={s.home} target="_blank" rel="noopener noreferrer"><b><bdi>{s.name}</bdi></b></a>}
      <span className="what">{s.sells}</span>
      <span className="where" data-near={s.region === "bahrain" || undefined}>{t(s.region)}</span>
      {s.products !== undefined && <span className="num">{t("products", { n: s.products.toLocaleString("en-US") })}</span>}
      {s.priced !== undefined && s.priced < 100 && <span className="num share">{t("withPrice", { p: s.priced })}</span>}
    </li>
  );

  return (
    <>
      <div className="field store-find">
        <label><span>{t("findStore")}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" /></label>
      </div>
      <div aria-live="polite">{words.length > 0 && !shown[0].length && !shown[1].length && <p className="none">{t("noStore")}</p>}</div>
      {shown[0].length > 0 && (
        <section className="block">
          <h2>{t("readStores")}</h2>
          <ul className="store-table">{(cut ? shown[0].slice(0, FIRST) : shown[0]).map(row)}</ul>
          {cut && <button type="button" className="btn ghost" onClick={() => setAll(true)}>{t("showAllStores", { n: shown[0].length })}</button>}
        </section>
      )}
      {shown[1].length > 0 && (
        <section className="block"><h2>{t("linkStores")}</h2><ul className="store-table short">{shown[1].map(row)}</ul></section>
      )}
    </>
  );
}
