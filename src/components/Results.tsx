"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ViewTransition, useEffect, useMemo, useState, useTransition } from "react";
import { useStored } from "@/hooks/useStored";
import { partPrice } from "@/lib/kinds";
import { judge, tooLow } from "@/lib/match";
import type { Filters, Payload, StoreLink } from "@/lib/server/query";
import { cheaper } from "@/lib/posted";
import { itemName, normalize, pretty, queryWords, words } from "@/lib/text";
import type { Hit } from "@/lib/types";
import { Card, Cards, Posted, SaveButton, placeOf } from "./Card";
import { FilterIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { RollingPrice, short } from "./Price";
import { Segment } from "./Segment";
import { StoreLinks } from "./StoreLinks";

type Mine = Record<string, { store: string; name?: string; url: string; price: number; at: string }[]>;
const NONE: Mine = {};

function toParams(q: string, f: Filters, base: Filters["condition"]): string {
  const p = new URLSearchParams({ q });
  if (f.condition !== base) p.set("condition", f.condition);
  if (f.region) p.set("region", f.region);
  if (f.store) p.set("store", f.store);
  if (f.min) p.set("min", f.min);
  if (f.max) p.set("max", f.max);
  if (f.stock) p.set("stock", "1");
  if (f.sort !== "price") p.set("sort", f.sort);
  return p.toString();
}

/** A filter changes the list and leaves the rest of the page alone. */
const STAY = { scroll: false, transitionTypes: ["filter"] };

/** The answer to a search. `children` is the search box, which sits above the best price. */
export function Results({ data, base, children }: { data: Payload; base: Filters["condition"]; children: React.ReactNode }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const { q, filters: f } = data;

  const [extra, setExtra] = useState<Hit[]>([]);
  const [live, setLive] = useState<Map<string, Hit>>(new Map());
  const [reading, setReading] = useState(data.live);
  const [showFilters, setShowFilters] = useState(false);
  const [mine, setMine] = useStored<Mine>("sadaf.mine", NONE);
  const [cleared, setCleared] = useState(0);
  const key = normalize(q);

  // A new filter keeps the page as it is and brings a new list. What was read for the old list goes.
  const [shown, setShown] = useState(data);
  if (shown !== data) {
    setShown(data);
    setExtra([]);
    setLive(new Map());
    setReading(data.live);
    if (shown.q !== data.q) {
      setShowFilters(false);
      setCleared(cleared + 1);
    }
  }

  // Read today's prices while the page is already usable.
  useEffect(() => {
    if (!data.live) return;
    const stop = new AbortController();
    (async () => {
      try {
        const res = await fetch(`/api/live?${toParams(q, f, "new")}&condition=${f.condition}`, { signal: stop.signal });
        if (!res.ok || !res.body) return;
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (rest + value).split("\n");
          rest = lines.pop()!;
          const hits = lines.filter(Boolean).map((l) => JSON.parse(l) as Hit);
          if (hits.length) {
            setLive((m) => new Map([...m, ...hits.map((h) => [h.id, h] as const)]));
            setReading((n) => Math.max(0, n - hits.length));
          }
        }
      } catch {
        // The saved prices stay on screen.
      } finally {
        if (!stop.signal.aborted) setReading(0);
      }
    })();
    return () => stop.abort();
  }, [data, q, f]);

  const { hits, unpriced, related } = useMemo(() => {
    const wanted = queryWords(data.corrected ?? q);
    const now = [...data.hits, ...extra].map((h) => (live.has(h.id) ? { ...live.get(h.id)!, more: h.more } : h));
    const known = new Set(now.map((h) => h.id));
    const late = [...live.values()].filter((h) => !known.has(h.id));
    const close: Hit[] = [...data.related];
    const add: Hit[] = [];
    for (const h of late) {
      if (h.price === null) continue;
      if ((f.min && h.price < Number(f.min)) || (f.max && h.price > Number(f.max)) || (f.stock && !h.inStock)) continue;
      const v = judge(wanted, normalize(h.title).split(" "));
      if (v.tier === "related") close.push({ ...h, ...v });
      else add.push(h);
    }
    for (const m of mine[key] ?? []) {
      add.push({ id: `mine-${m.store}`, store: m.store, shop: m.name ?? data.links.find((s) => s.id === m.store)?.name ?? "", title: q, url: m.url, image: null, price: m.price, was: null, original: null, before: null, region: data.links.find((s) => s.id === m.store)?.region ?? "bahrain", used: f.condition === "used", inStock: true, checkedAt: m.at, tier: "match" });
    }
    let all = [...now.filter((h) => h.price !== null), ...add];
    const prices = all.filter((h) => h.inStock).map((h) => h.price!);
    const least = partPrice(wanted, prices, f.condition === "used");
    const low = tooLow(wanted, prices, f.condition === "used");
    const floor = Math.max(low, least);
    if (floor) {
      close.push(...all.filter((h) => h.price! < floor).map((h) => ({ ...h, tier: "related" as const, reason: h.price! < low ? ("low-price" as const) : ("part" as const) })));
      all = all.filter((h) => h.price! >= floor);
    }
    if (f.sort !== "relevance") {
      const dir = f.sort === "price" ? 1 : -1;
      all.sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(!!a.old) - Number(!!b.old) || dir * (a.price! - b.price!));
    }
    // With nothing found, the nearest models are first in the list and stay there.
    const done = new Set([...live.values()].filter((h) => h.price !== null).map((h) => h.id));
    return { hits: all, unpriced: data.unpriced.filter((h) => !done.has(h.id)), related: all.length ? close.sort((a, b) => a.price! - b.price!) : close };
  }, [data, extra, live, mine, key, q, f]);

  const stocked = hits.filter((h) => h.inStock).sort(cheaper);
  // Where the list goes back to low prices, because the ads from here on are over a year old.
  const firstOld = f.sort === "relevance" ? undefined : hits.find((h) => h.old && h.inStock);
  const best = stocked[0];
  // "Sofa" does not say which one, and "BMW" not the year.
  const asked = new Set(words(data.corrected ?? q));
  const named = !!best && words(best.title).filter((w) => (best.used || /[a-z\u0600-\u06ff]{3}/.test(w)) && !asked.has(w)).length > 0;
  const second = best && (stocked.find((h) => h.store !== best.store) ?? (data.next && data.next.store !== best.store ? data.next : null));
  const total = Math.max(data.total + (hits.length - data.hits.length - extra.length), hits.length);
  const storeCount = Math.max(data.storeCount, new Set(hits.map((h) => h.store)).size);
  const change = (next: Partial<Filters>) => start(() => router.push(`${path}?${toParams(q, { ...f, ...next }, base)}`, STAY));
  /** Used when a price box is left or Enter is pressed, so there is no extra button to find. */
  const prices = (form: HTMLFormElement) => {
    const d = new FormData(form);
    const [min, max] = [String(d.get("min") ?? "").trim(), String(d.get("max") ?? "").trim()];
    if (min !== f.min || max !== f.max) change({ min, max });
  };
  const places = data.places;
  const empty = !best && !reading && !unpriced.length;
  const active = [f.store, f.min || f.max, f.stock, f.sort !== "price", f.condition !== base].filter(Boolean).length;

  const loadMore = async () => {
    const res = await fetch(`/api/search?${toParams(q, f, "new")}&condition=${f.condition}&offset=${data.hits.length + extra.length}`);
    if (res.ok) {
      const have = new Set([...data.hits, ...extra].map((h) => h.id));
      const next = ((await res.json()) as Payload).hits.filter((h) => !have.has(h.id));
      start(() => setExtra((x) => [...x, ...next]));
    }
  };

  const setMinePrice = ({ id, name, url }: StoreLink, price: number) =>
    setMine({ ...mine, [key]: [...(mine[key] ?? []).filter((m) => m.store !== id), { store: id, name, url, price, at: new Date().toISOString() }] });
  const removeMine = (store: string) => setMine({ ...mine, [key]: (mine[key] ?? []).filter((m) => m.store !== store) });

  return (
    <div className={data.cars ? "wrap results cars" : "wrap results"} data-wait={pending || undefined}>
      {children}
      <p className="sr" role="status">{total === 1 ? t("countOne") : t("countLine", { n: total.toLocaleString("en-US"), s: storeCount.toLocaleString("en-US") })}{reading > 0 && ` ${t("checking", { n: reading })}`}</p>
      {!empty && (data.corrected || data.ignored.length > 0) && (
        <p className="fixed-words">{data.corrected && t("corrected", { q: pretty(data.corrected) })} {data.ignored.length > 0 && t("ignored", { words: data.ignored.join(", ") })}</p>
      )}

      {best ? (
        <section className="best" aria-label={t("cheapest")}>
          <a className="best-photo" href={best.url} target="_blank" rel="noopener noreferrer nofollow" tabIndex={-1} aria-hidden="true">
            <ViewTransition name={itemName(data.corrected ?? q)} share="fly" update="card" default="none"><Photo src={best.image} width={1000} eager /></ViewTransition>
          </a>
          <div className="best-main">
            {/* With a word left out, what was asked for is not what is shown. */}
            <h1 dir="auto">{data.ignored.length ? best.title : pretty(data.corrected ?? q)}</h1>
            <RollingPrice value={best.price!} />
            {named && !data.ignored.length && <p className="best-name" dir="auto">{best.title}</p>}
            <p className="best-store"><b><bdi>{best.shop}</bdi></b>{best.region !== "bahrain" && <span>{best.region === "gulf" ? t("gulfShipping", { place: t(placeOf(best)) }) : t("shipping")}</span>}<Posted hit={best} /></p>
            <div className="best-act">
              <a className="btn" href={best.url} target="_blank" rel="noopener noreferrer nofollow">{t("open")}</a>
              <SaveButton hit={best} label />
            </div>
            {second && second.price! > best.price! && <p className="best-next">{t("saves", { amount: `\u2066${short(second.price! - best.price!)} BHD\u2069`, store: second.shop })}</p>}
          </div>
        </section>
      ) : (
        <section className="none"><h1 dir="auto">{reading ? pretty(data.corrected ?? q) : t("noneTitle", { q: pretty(q) })}</h1></section>
      )}

      <div className="bar" hidden={empty && !active}>
        {places.length > 2 && (
          <Segment at={places.indexOf(data.region)} label={t("where")}>
            {places.map((p) => (<Link key={p} scroll={false} transitionTypes={STAY.transitionTypes} href={`${path}?${toParams(q, { ...f, region: p, store: "" }, base)}`} aria-current={data.region === p ? "true" : undefined}>{t(p)}</Link>))}
          </Segment>
        )}
        {data.refine.length > 1 && (
          <nav className="refine" aria-label={t("narrow")}>
            {data.refine.map((w) => (<Link key={w} href={`${path}?${toParams(`${data.corrected ?? q} ${w}`, f, base)}`}>{lang === "ar" ? pretty(w).replace("inch", "بوصة") : pretty(w)}</Link>))}
          </nav>
        )}
        <button type="button" className="btn soft filter-btn" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters(!showFilters)}>
          <FilterIcon /><span>{t("filters")}</span>{active > 0 && <span className="count">{active}</span>}
        </button>
        <span className="reading" data-on={reading > 0 || undefined} aria-hidden="true" />
      </div>

      <div className="drawer" data-open={showFilters || undefined} inert={!showFilters}>
        <form
          id="filters"
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            prices(e.currentTarget);
          }}
        >
          <Pick label={t("condition")} value={f.condition} onChange={(v) => change({ condition: v as Filters["condition"] })} options={[["new", t("condNew")], ["used", t("condUsed")], ["all", t("condAll")]]} />
          <Pick label={t("sort")} value={f.sort} onChange={(v) => change({ sort: v as Filters["sort"] })} options={[["price", t("sortPrice")], ["price-desc", t("sortHigh")], ["relevance", t("sortBest")]]} />
          <Pick label={t("stores")} value={f.store} onChange={(v) => change({ store: v })} options={[["", t("allStores")], ...data.stores.map((x): [string, string] => [x.id, `${x.name} (${x.count})`])]} />
          <label className="field"><span>{t("minPrice")}</span><input key={cleared} name="min" inputMode="decimal" defaultValue={f.min} placeholder="0" onBlur={(e) => prices(e.currentTarget.form!)} /></label>
          <label className="field"><span>{t("maxPrice")}</span><input key={cleared} name="max" inputMode="decimal" defaultValue={f.max} placeholder="1000" onBlur={(e) => prices(e.currentTarget.form!)} /></label>
          <div className="last">
            {active > 0 && <button type="button" className="text-btn" onClick={() => { setCleared(cleared + 1); start(() => router.push(`${path}?q=${encodeURIComponent(q)}`, STAY)); }}>{t("reset")}</button>}
            <label className="check"><input type="checkbox" role="switch" checked={f.stock} onChange={(e) => change({ stock: e.target.checked })} /> {t("inStock")}</label>
          </div>
          <button type="submit" className="sr" tabIndex={-1}>{t("apply")}</button>
        </form>
      </div>

      {hits.length > 1 && (
        <Cards>
          {hits.filter((h) => h !== best).flatMap((h) => [
            h === firstOld && !best?.old && <li key="old" className="older">{t("older")}</li>,
            <Card key={h.id} hit={h} tag={f.condition !== "used"} onRemove={h.id.startsWith("mine-") ? () => removeMine(h.store) : undefined} />,
          ])}
        </Cards>
      )}
      {data.hits.length + extra.length < data.total && <button type="button" className="btn soft more" onClick={loadMore}>{t("showMore")}</button>}

      {unpriced.length > 0 && (
        <details className="fold" open={!hits.length}>
          <summary>{t("unpricedTitle")}</summary>
          <ul className="cards">{unpriced.map((h) => (<Card key={h.id} hit={live.get(h.id) ?? h} tag={f.condition !== "used"} />))}</ul>
        </details>
      )}
      {/* With nothing found, the nearest things stand right under the answer. */}
      {empty && related.length > 0 && <ul className="cards" aria-label={t("relatedTitle")}>{related.map((h) => (<Card key={h.id} hit={h} tag={f.condition !== "used"} />))}</ul>}
      {!empty && related.length > 0 && (
        <details className="fold" open={!hits.length}>
          <summary>{t("relatedTitle")}</summary>
          <ul className="cards">{related.map((h) => (<Card key={h.id} hit={h} tag={f.condition !== "used"} />))}</ul>
        </details>
      )}
      <details className="fold" open={!hits.length && !related.length}>
        <summary>{t(f.condition === "used" ? "usedMarkets" : "alsoTitle")}</summary>
        <StoreLinks links={data.links} onAdd={setMinePrice} />
      </details>
    </div>
  );
}

function Pick({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="field"><span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, text]) => (<option key={v} value={v}>{text}</option>))}</select>
    </label>
  );
}
