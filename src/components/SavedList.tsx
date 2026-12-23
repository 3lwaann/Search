"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSaved } from "@/hooks/useStored";
import type { Hit } from "@/lib/types";
import { Card } from "./Card";
import { useLang } from "./Lang";
import { short } from "./Price";

export function SavedList() {
  const { t } = useLang();
  const [saved] = useSaved();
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

  if (!saved.length) return (<div className="none"><p>{t("savedEmpty")}</p><Link className="btn" href="/">{t("navSearch")}</Link></div>);

  return (
    <>
      {failed && <p role="alert" className="nothing">{t("error")}</p>}
      <ul className="cards" data-wait={busy || undefined}>
        {saved.map((s) => {
          const h = now.get(s.url);
          const shop = h?.shop ?? s.shop ?? new URL(s.url).hostname.replace(/^www\./, "");
          const change = h?.price != null && s.price !== null ? Math.round((h.price - s.price) * 1000) / 1000 : 0;
          const hit: Hit = h ?? { id: s.url, store: s.store, shop, title: s.title, url: s.url, image: s.image, price: s.price, was: null, original: null, region: "bahrain", used: false, inStock: true, before: null, checkedAt: null, tier: "match" };
          return <Card key={s.url} hit={{ ...hit, title: s.title, image: s.image, url: s.url, price: hit.price ?? s.price }} note={change ? t(change < 0 ? "wentDown" : "wentUp", { amount: `${short(Math.abs(change))} BHD` }) : undefined} />;
        })}
      </ul>
    </>
  );
}
