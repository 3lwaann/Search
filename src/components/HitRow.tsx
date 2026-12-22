"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSaved } from "@/hooks/useStored";
import { formatBhd } from "@/lib/money";
import type { T } from "@/lib/i18n";
import type { Hit } from "@/lib/types";
import { HeartIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price } from "./Price";

export function ago(iso: string, t: T, now: number): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 3) return t("justNow");
  if (m < 60) return t("minutes", { n: m });
  if (m < 60 * 24) return t("hours", { n: Math.round(m / 60) });
  return m < 60 * 48 ? t("day") : t("days", { n: Math.round(m / 1440) });
}

/** The time since a check, filled in after load so server and browser clocks cannot disagree. */
export function Checked({ at }: { at: string | null }) {
  const { t } = useLang();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, []);
  if (!at) return <span>{t("notChecked")}</span>;
  // The server cannot know the time on the visitor's screen, so it holds the space with a hidden line of the same length.
  return now ? <span>{t("checkedAgo", { t: ago(at, t, now) })}</span> : <span className="hold" aria-hidden="true">{t("checkedAgo", { t: ago(new Date(0).toISOString(), t, 25 * 60_000) })}</span>;
}

export function SaveButton({ hit, label = false }: { hit: Hit; label?: boolean }) {
  const { t } = useLang();
  const [saved, setSaved] = useSaved();
  const on = saved.some((s) => s.url === hit.url);
  const toggle = () =>
    setSaved(on ? saved.filter((s) => s.url !== hit.url) : [{ url: hit.url, title: hit.title, store: hit.store, shop: hit.shop, image: hit.image, price: hit.price, savedAt: new Date().toISOString() }, ...saved].slice(0, 100));
  return (
    <button type="button" className={on ? "save on" : "save"} aria-pressed={on} aria-label={`${t(on ? "saved" : "save")}: ${hit.title}`} onClick={toggle}>
      <HeartIcon on={on} />
      {label && <span>{t(on ? "saved" : "save")}</span>}
    </button>
  );
}

export function HitRow({ hit, cheapest, low = false }: { hit: Hit; cheapest?: number; low?: boolean }) {
  const { t } = useLang();
  const diff = cheapest !== undefined && hit.price !== null && hit.inStock ? hit.price - cheapest : 0;
  return (
    <li className={["row", !hit.inStock && "out", low && "low"].filter(Boolean).join(" ")} id={`hit-${hit.id}`}>
      <Photo src={hit.image} />
      <div className="row-main">
        <a href={hit.url} target="_blank" rel="noopener noreferrer nofollow" className="row-title" dir="auto">{hit.title}</a>
        <p className="row-meta">
          {hit.used && <span className="tag">{t("usedTag")}</span>}
          {!hit.inStock && <span className="tag">{t("outOfStock")}</span>}
          {hit.reason && <span className="tag">{t(hit.reason)}</span>}
          {hit.more ? <span>{hit.more === 1 ? t("more1") : t("more", { n: hit.more })}</span> : null}
          <Before hit={hit} />
          <Checked at={hit.checkedAt} />
        </p>
      </div>
      <p className="row-store">
        <b><bdi>{hit.shop}</bdi></b>
        <span>{hit.delivery != null ? t("delivery", { amount: `${formatBhd(hit.delivery)} BHD` }) : hit.region === "bahrain" ? t("bahrain") : hit.region === "gulf" ? t("fromGulf", { place: t(placeOf(hit)) }) : t("fromWorld")}</span>
      </p>
      <div className="row-price">
        {hit.price !== null ? <Price value={hit.price} /> : <span className="ask">{t(hit.used ? "askSeller" : "noPrice")}</span>}
        {hit.was !== null && hit.price !== null && hit.was > hit.price && <s dir="ltr">{formatBhd(hit.was)}</s>}
        {hit.original && <span className="orig" dir="ltr">{hit.original.amount.toLocaleString("en-US")} {hit.original.currency}</span>}
        {diff > 0 && <span className="diff">{t("than", { amount: formatBhd(diff) })}</span>}
      </div>
      <SaveButton hit={hit} />
    </li>
  );
}

/** The name of the Gulf country a store ships from. */
export const placeOf = ({ country }: Hit) => (country === "AE" || country === "SA" || country === "KW" || country === "QA" || country === "OM" ? country : "theGulf");

/** What the price was before it last changed. */
export function Before({ hit }: { hit: Hit }) {
  const { lang, t } = useLang();
  if (!hit.before || hit.price === null || hit.before.price === hit.price) return null;
  const day = new Date(hit.before.day).toLocaleDateString(lang === "ar" ? "ar-BH-u-nu-latn" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const down = hit.price < hit.before.price;
  return <span className={down ? "drop" : undefined}>{t(down ? "down" : "up", { price: formatBhd(hit.before.price), day })}</span>;
}

export function Tile({ hit, heading, href, shop = true }: { hit: Hit; heading?: string; href?: string; shop?: boolean }) {
  const { t } = useLang();
  const inside = (
    <>
      <Photo src={hit.image} />
      <span className="tile-title" dir="auto">{heading ?? hit.title}</span>
      <span className="tile-foot">
        {hit.price !== null && <Price value={hit.price} />}
        {hit.was !== null && hit.price !== null && <s dir="ltr">{formatBhd(hit.was)}</s>}
        {shop && <span className="tile-store">{t("at", { store: hit.shop })}</span>}
        {!shop && !hit.inStock && <span className="tile-store">{t("outOfStock")}</span>}
      </span>
    </>
  );
  return href ? <Link className="tile" href={href} prefetch={false}>{inside}</Link> : <a className="tile" href={hit.url} target="_blank" rel="noopener noreferrer nofollow">{inside}</a>;
}
