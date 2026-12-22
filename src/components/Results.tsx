"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useStored } from "@/hooks/useStored";
import { judge, tooLow } from "@/lib/match";
import { formatBhd } from "@/lib/money";
import type { Filters, Payload, StoreLink } from "@/lib/server/query";
import { normalize, pretty, queryWords } from "@/lib/text";
import type { Hit } from "@/lib/types";
import { Checked, HitRow, SaveButton, placeOf } from "./HitRow";
import { FilterIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price } from "./Price";
import { StoreLinks } from "./StoreLinks";
import { Strand } from "./Strand";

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

/** The answer to a search. `children` is the search box, which sits above the best price. */
export function Results({ data, base, children }: { data: Payload; base: Filters["condition"]; children: React.ReactNode }) {
  const { t } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const { q, filters: f } = data;

  const [extra, setExtra] = useState<Hit[]>([]);
  const [live, setLive] = useState<Map<string, Hit>>(new Map());
  const [reading, setReading] = useState(data.live);
  const [showFilters, setShowFilters] = useState(false);
  const [mine, setMine] = useStored<Mine>("sadaf.mine", NONE);
  const list = useRef<HTMLUListElement>(null);
  const key = normalize(q);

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
    // The component is remounted for every new search, so this runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { hits, unpriced, related } = useMemo(() => {
    const words = queryWords(data.corrected ?? q);
    const now = [...data.hits, ...extra].map((h) => (live.has(h.id) ? { ...live.get(h.id)!, more: h.more } : h));
    const known = new Set(now.map((h) => h.id));
    const late = [...live.values()].filter((h) => !known.has(h.id));
    const close: Hit[] = [...data.related];
    const add: Hit[] = [];
    for (const h of late) {
      if (h.price === null) continue;
      if ((f.min && h.price < Number(f.min)) || (f.max && h.price > Number(f.max)) || (f.stock && !h.inStock)) continue;
      const v = judge(words, normalize(h.title).split(" "));
      if (v.tier === "related") close.push({ ...h, ...v });
      else add.push(h);
    }
    for (const m of mine[key] ?? []) {
      add.push({ id: `mine-${m.store}`, store: m.store, shop: m.name ?? data.links.find((s) => s.id === m.store)?.name ?? "", title: q, url: m.url, image: null, price: m.price, was: null, original: null, before: null, region: data.links.find((s) => s.id === m.store)?.region ?? "bahrain", used: f.condition === "used", inStock: true, checkedAt: m.at, tier: "match" });
    }
    let all = [...now.filter((h) => h.price !== null), ...add];
    const floor = tooLow(words, all.filter((h) => h.inStock).map((h) => h.price!));
    if (floor) {
      close.push(...all.filter((h) => h.price! < floor).map((h) => ({ ...h, tier: "related" as const, reason: "low-price" as const })));
      all = all.filter((h) => h.price! >= floor);
    }
    if (f.sort !== "relevance") {
      const dir = f.sort === "price" ? 1 : -1;
      all.sort((a, b) => Number(b.inStock) - Number(a.inStock) || dir * (a.price! - b.price!));
    }
    const done = new Set([...live.values()].filter((h) => h.price !== null).map((h) => h.id));
    return { hits: all, unpriced: data.unpriced.filter((h) => !done.has(h.id)), related: close.sort((a, b) => a.price! - b.price!) };
  }, [data, extra, live, mine, key, q, f]);

  const stocked = hits.filter((h) => h.inStock).sort((a, b) => a.price! - b.price!);
  const best = stocked[0];
  const second = best && (stocked.find((h) => h.store !== best.store) ?? (data.next && data.next.store !== best.store ? data.next : null));
  const pearls = useMemo(() => {
    const seen = new Set<string>();
    return [...stocked.map((h) => ({ id: h.id, price: h.price!, shop: h.shop })), ...data.strand]
      .filter((p) => !seen.has(p.id) && seen.add(p.id) && (!live.get(p.id) || live.get(p.id)!.price === p.price))
      .sort((a, b) => a.price - b.price);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hits, data.strand, live]);

  // Prices read just now can be lower than the saved ones.
  const places = data.places.map((p) => {
    const lowest = stocked.find((h) => !p.region || h.region === p.region)?.price ?? null;
    return { ...p, price: lowest === null || (p.price !== null && p.price < lowest) ? p.price : lowest };
  });
  const total = Math.max(data.total + (hits.length - data.hits.length - extra.length), hits.length);
  const storeCount = Math.max(data.storeCount, new Set(hits.map((h) => h.store)).size);
  const change = (next: Partial<Filters>) => start(() => router.push(`${path}?${toParams(q, { ...f, ...next }, base)}`, { scroll: false }));
  /** Used when a price box is left or Enter is pressed, so there is no extra button to find. */
  const prices = (form: HTMLFormElement) => {
    const d = new FormData(form);
    const [min, max] = [String(d.get("min") ?? "").trim(), String(d.get("max") ?? "").trim()];
    if (min !== f.min || max !== f.max) change({ min, max });
  };
  const shownPlaces = places.filter((p) => p.price !== null || !p.region || p.region === f.region);
  const active = [f.store, f.min || f.max, f.stock, f.sort !== "price", f.condition !== base].filter(Boolean).length;

  const loadMore = async () => {
    const res = await fetch(`/api/search?${toParams(q, f, "new")}&condition=${f.condition}&offset=${data.hits.length + extra.length}`);
    if (res.ok) {
      const have = new Set([...data.hits, ...extra].map((h) => h.id));
      const next = ((await res.json()) as Payload).hits.filter((h) => !have.has(h.id));
      setExtra((x) => [...x, ...next]);
    }
  };

  const pick = (id: string) => {
    const row = document.getElementById(`hit-${id}`);
    if (!row) return;
    row.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    row.classList.remove("flash");
    requestAnimationFrame(() => row.classList.add("flash"));
  };

  const setMinePrice = ({ id, name, url }: StoreLink, price: number) =>
    setMine({ ...mine, [key]: [...(mine[key] ?? []).filter((m) => m.store !== id), { store: id, name, url, price, at: new Date().toISOString() }] });
  const removeMine = (store: string) => setMine({ ...mine, [key]: (mine[key] ?? []).filter((m) => m.store !== store) });

  return (
    <div className={pending ? "wait" : undefined}>
      <section className="velvet" aria-label={t("cheapest")}>
        <div className="wrap">
          {children}
          {best ? (
            <div className="best">
              <div className="best-photo"><Photo src={best.image} eager /></div>
              <div className="best-main">
                <div className="best-top">
                  <h1 dir="auto">{pretty(data.corrected ?? q)}</h1>
                  <p className="best-price"><Price value={best.price!} /></p>
                </div>
                <div className="best-rest">
                  <p className="best-line">
                    <b>{t("atStore", { store: best.shop })}</b>{" "}
                    {second && second.price! <= best.price! ? t("samePrice", { store: second.shop }) : second ? t("saves", { amount: `${formatBhd(second.price! - best.price!)} BHD`, store: second.shop }) : t("onlyStore")}
                  </p>
                  {best.region !== "bahrain" && <p className="best-line">{best.region === "gulf" ? t("gulfShipping", { place: t(placeOf(best)) }) : t("shipping")}</p>}
                  <div className="best-act">
                    <a className="btn" href={best.url} target="_blank" rel="noopener noreferrer nofollow">{t("open")}</a>
                    <SaveButton hit={best} label />
                  </div>
                </div>
              </div>
              <Strand pearls={pearls} onPick={pick} />
            </div>
          ) : (
            <div className="none">
              <h1 dir="auto">{reading ? pretty(data.corrected ?? q) : t("noneTitle", { q })}</h1>
              {!reading && <p>{t("noneText")}</p>}
            </div>
          )}
        </div>
      </section>

      <div className="wrap body">
        {shownPlaces.length > 2 && (
          <nav className="places" aria-label={t("where")}>
            {shownPlaces.map((p) => (
              <Link key={p.region} scroll={false} href={`${path}?${toParams(q, { ...f, region: p.region, store: "" }, base)}`} aria-current={f.region === p.region ? "true" : undefined}>
                <span>{t(p.region || "everywhere")}</span>
                <b>{p.price !== null ? <bdi>{formatBhd(p.price)}</bdi> : t("noneHere")}</b>
              </Link>
            ))}
          </nav>
        )}

        <div className="bar">
          <p className="bar-count" role="status">
            {total === 0 ? null : total === 1 ? t("countOne") : t("countLine", { n: total.toLocaleString("en-US"), s: storeCount.toLocaleString("en-US") })}
            {data.corrected && <span>{t("corrected", { q: pretty(data.corrected) })}</span>}
            {data.ignored.length > 0 && <span>{t("ignored", { words: data.ignored.join(", ") })}</span>}
            {reading > 0 && <span>{t("checking", { n: reading })}</span>}
          </p>
          {data.refine.length > 1 && (
            <nav className="refine" aria-label={t("narrow")}>
              {data.refine.map((w) => (<Link key={w} href={`${path}?${toParams(`${data.corrected ?? q} ${w}`, f, base)}`}>{pretty(w)}</Link>))}
            </nav>
          )}
          <button type="button" className="btn ghost small" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters(!showFilters)}>
            <FilterIcon /> {t("filters")}{active > 0 && <span className="count">{active}</span>}
          </button>
        </div>

        <form
          id="filters"
          className="filters"
          hidden={!showFilters}
          onSubmit={(e) => {
            e.preventDefault();
            prices(e.currentTarget);
          }}
        >
          <Pick label={t("condition")} value={f.condition} onChange={(v) => change({ condition: v as Filters["condition"] })} options={[["new", t("condNew")], ["used", t("condUsed")], ["all", t("condAll")]]} />
          <Pick label={t("sort")} value={f.sort} onChange={(v) => change({ sort: v as Filters["sort"] })} options={[["price", t("sortPrice")], ["price-desc", t("sortHigh")], ["relevance", t("sortBest")]]} />
          <Pick label={t("stores")} value={f.store} onChange={(v) => change({ store: v })} options={[["", t("allStores")], ...data.stores.map((x): [string, string] => [x.id, `${x.name} (${x.count})`])]} />
          <div className="pair">
            <label className="field"><span>{t("minPrice")}</span><input name="min" inputMode="decimal" defaultValue={f.min} placeholder="0" onBlur={(e) => prices(e.currentTarget.form!)} /></label>
            <label className="field"><span>{t("maxPrice")}</span><input name="max" inputMode="decimal" defaultValue={f.max} placeholder="1000" onBlur={(e) => prices(e.currentTarget.form!)} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={f.stock} onChange={(e) => change({ stock: e.target.checked })} /> {t("inStock")}</label>
          {active > 0 && <button type="button" className="text-btn" onClick={() => start(() => router.push(`${path}?q=${encodeURIComponent(q)}`, { scroll: false }))}>{t("reset")}</button>}
          <button type="submit" className="sr" tabIndex={-1}>{t("apply")}</button>
        </form>

        <div>
          {hits.length > 0 && (
            <ul className="rows" ref={list}>
              {hits.map((h) =>
                h.id.startsWith("mine-") ? (
                  <li key={h.id} className="row mine" id={`hit-${h.id}`}>
                    <Photo src={null} />
                    <div className="row-main">
                      <a href={h.url} target="_blank" rel="noopener noreferrer nofollow" className="row-title">{pretty(q)}</a>
                      <p className="row-meta"><span className="tag">{t("addedByYou")}</span><Checked at={h.checkedAt} /><button type="button" className="text-btn" onClick={() => removeMine(h.store)}>{t("remove")}</button></p>
                    </div>
                    <p className="row-store"><b><bdi>{h.shop}</bdi></b></p>
                    <div className="row-price"><Price value={h.price!} />{best && h.price! > best.price! && <span className="diff">{t("than", { amount: formatBhd(h.price! - best.price!) })}</span>}</div>
                    <span />
                  </li>
                ) : (
                  <HitRow key={h.id} hit={h} cheapest={best?.price ?? undefined} low={h === best} />
                ),
              )}
            </ul>
          )}
          {data.hits.length + extra.length < data.total && <button type="button" className="btn ghost wide" onClick={loadMore}>{t("showMore")}</button>}

          {unpriced.length > 0 && (
            <details className="fold" open={!hits.length}>
              <summary>{t("unpricedTitle")} ({unpriced.length})</summary>
              <ul className="rows">{unpriced.map((h) => (<HitRow key={h.id} hit={live.get(h.id) ?? h} />))}</ul>
            </details>
          )}
          {related.length > 0 && (
            <details className="fold">
              <summary>{t("relatedTitle")} ({related.length})</summary>
              <p className="fold-text">{t("relatedText")}</p>
              <ul className="rows">{related.map((h) => (<HitRow key={h.id} hit={h} />))}</ul>
            </details>
          )}
        </div>

      <section className="block also">
        <h2>{t(f.condition === "used" ? "usedMarkets" : "alsoTitle")}</h2>
        <p>{t("alsoText", { q })}</p>
        <StoreLinks links={data.links} q={q} onAdd={setMinePrice} />
      </section>
      </div>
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
