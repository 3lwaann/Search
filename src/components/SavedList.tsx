"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSaved } from "@/hooks/useStored";
import { formatBhd } from "@/lib/money";
import type { Hit } from "@/lib/types";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price } from "./Price";

export function SavedList() {
  const { t } = useLang();
  const [saved, setSaved] = useSaved();
  const [now, setNow] = useState<Map<string, Hit>>(new Map());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  const check = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/check", { method: "POST", body: JSON.stringify(saved.map((s) => s.url)) });
      if (!res.ok) throw new Error(String(res.status));
      setNow(new Map(((await res.json()) as Hit[]).map((h) => [h.url, h])));
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  useEffect(() => {
    if (started.current || !saved.length) return;
    started.current = true;
    const first = setTimeout(() => void check(), 0);
    return () => clearTimeout(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.length]);

  if (!saved.length) return (<div className="none"><h2>{t("savedEmpty")}</h2><p>{t("savedEmptyText")}</p><Link className="btn" href="/">{t("navSearch")}</Link></div>);

  return (
    <>
      <button type="button" className="btn ghost" onClick={check} disabled={busy}>{t("recheck")}</button>
      {failed && <p role="alert">{t("error")}</p>}
      <ul className={busy ? "rows wait" : "rows"}>
        {saved.map((s) => {
          const h = now.get(s.url);
          const price = h?.price ?? s.price;
          const shop = h?.shop ?? s.shop ?? new URL(s.url).hostname.replace(/^www\./, "");
          const change = h?.price != null && s.price !== null ? Math.round((h.price - s.price) * 1000) / 1000 : null;
          return (
            <li key={s.url} className="row plan">
              <Photo src={s.image} shop={shop} />
              <div className="row-main">
                <a className="row-title" dir="auto" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a>
                <p className="row-meta">
                  <b>{shop}</b>
                  {h && !h.inStock && <span className="tag">{t("outOfStock")}</span>}
                  {change !== null && <span className={change < 0 ? "drop" : undefined}>{change === 0 ? t("same") : t(change < 0 ? "wentDown" : "wentUp", { amount: `${formatBhd(Math.abs(change))} BHD` })}</span>}
                  <button type="button" className="text-btn" onClick={() => setSaved(saved.filter((x) => x.url !== s.url))}>{t("remove")}</button>
                </p>
              </div>
              <div className="row-price">{price !== null && <Price value={price} />}</div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
