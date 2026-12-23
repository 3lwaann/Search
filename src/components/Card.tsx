"use client";

import { Children, ViewTransition, isValidElement, useEffect, useState } from "react";
import { useSaved } from "@/hooks/useStored";
import { flyToSaved, tick } from "@/lib/fly";
import type { T } from "@/lib/i18n";
import { monthName } from "@/lib/posted";
import type { Hit } from "@/lib/types";
import { CloseIcon, HeartIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price, short } from "./Price";

export function SaveButton({ hit, label = false }: { hit: Hit; label?: boolean }) {
  const { t } = useLang();
  const [saved, setSaved] = useSaved();
  const on = saved.some((s) => s.url === hit.url);
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    tick();
    if (!on) flyToSaved(e.currentTarget);
    setSaved(on ? saved.filter((s) => s.url !== hit.url) : [{ url: hit.url, title: hit.title, store: hit.store, shop: hit.shop, image: hit.image, price: hit.price, savedAt: new Date().toISOString() }, ...saved].slice(0, 100));
  };
  return (
    <button type="button" className={label ? "btn soft save" : "save round"} aria-pressed={on} aria-label={`${t(on ? "saved" : "save")}: ${hit.title}`} onClick={toggle}>
      <HeartIcon on={on} />
      {label && <span>{t(on ? "saved" : "save")}</span>}
    </button>
  );
}

/** The country of a Gulf store, when it is known. */
export const placeOf = ({ country }: Hit) => (country === "AE" || country === "SA" || country === "KW" || country === "QA" || country === "OM" ? country : "theGulf");

/** Where it ships from. Nothing for a store in Bahrain. */
export const from = (hit: Hit, t: T) => (hit.region === "bahrain" ? "" : hit.region === "gulf" ? t(placeOf(hit)) : t("import"));

const DAY = 86_400_000;
/** A price that was not checked for three days says so. Filled in after load, so server and browser clocks cannot disagree. */
function useOld(at: string | null): number {
  const [days, setDays] = useState(0);
  useEffect(() => {
    if (!at) return;
    const wait = setTimeout(() => setDays(Math.floor((Date.now() - Date.parse(at)) / DAY)), 0);
    return () => clearTimeout(wait);
  }, [at]);
  return days >= 3 ? days : 0;
}

/** When a car ad was put online, and that the car may be gone when that is long ago. */
export function Posted({ hit }: { hit: Hit }) {
  const { lang, t } = useLang();
  if (!hit.posted) return null;
  return <span className="posted" data-old={hit.old}>{t(hit.old ? "postedOld" : "posted", { when: monthName(hit.posted, lang) })}</span>;
}

/** Cards that keep their place in a new order glide to it. New ones fade in. */
export function Cards({ children }: { children: React.ReactNode }) {
  return <ul className="cards">{Children.map(children, (c) => (isValidElement(c) ? <ViewTransition key={c.key} default="none" enter="card" exit="card" update="card">{c}</ViewTransition> : c))}</ul>;
}

/** One product: a photo, its price, its name and its store. `note` is extra news about it, `onRemove` puts a remove button in place of the heart. `tag` is off where everything is used. `cut` shows how much the store took off. */
export function Card({ hit, low = false, store = true, note, onRemove, tag = true, cut = false }: { hit: Hit; low?: boolean; store?: boolean; note?: string; onRemove?: () => void; tag?: boolean; cut?: boolean }) {
  const { t } = useLang();
  const old = useOld(hit.checkedAt);
  const notes = [store && hit.shop, from(hit, t), tag && hit.used && t("usedTag"), !hit.inStock && t("outOfStock"), hit.reason && t(hit.reason), old > 0 && t("days", { n: old })].filter(Boolean);
  const was = hit.was !== null && hit.price !== null && hit.was > hit.price ? hit.was : null;
  return (
    <li className={["card", !hit.inStock && "out", low && "low"].filter(Boolean).join(" ")}>
      <a href={hit.url} target="_blank" rel="noopener noreferrer nofollow">
        <Photo src={hit.image} />
        {cut && was && <span className="card-cut">{`\u2066−${Math.round((1 - hit.price! / was) * 100)}%\u2069`}</span>}
        <span className="card-price">{hit.price !== null ? <Price value={hit.price} /> : t(hit.used ? "askSeller" : "noPrice")}{was && <s dir="ltr">{short(was)}</s>}</span>
        <span className="card-title" dir="auto">{hit.title}</span>
        <span className="card-store">{notes.map((n, i) => (<bdi key={i}>{n}</bdi>))}</span>
        <Posted hit={hit} />
        {note && <span className="card-note">{note}</span>}
      </a>
      {onRemove ? <button type="button" className="save round" aria-label={`${t("remove")}: ${hit.title}`} onClick={onRemove}><CloseIcon /></button> : <SaveButton hit={hit} />}
    </li>
  );
}
