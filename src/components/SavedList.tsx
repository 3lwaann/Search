"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSaved } from "@/hooks/useStored";
import type { Hit } from "@/lib/types";
import { Card } from "./Card";
import { HeartIcon } from "./Icons";
import { useLang } from "./Lang";
import { short } from "./Price";

const never = () => () => {};

/** What someone saved, with today's prices. While the list is short, `ideas` below it are ready to be saved. */
export function SavedList({ ideas }: { ideas: React.ReactNode }) {
  const { t } = useLang();
  const [saved] = useSaved();
  const [now, setNow] = useState<Map<string, Hit>>(new Map());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  // The server cannot know what is saved, so "nothing saved" waits for the browser.
  const ready = useSyncExternalStore(never, () => true, () => false);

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

  return (
    <>
      {ready && !saved.length && <div className="empty"><HeartIcon /><p>{t("savedEmpty")}</p></div>}
      {failed && <p role="alert" className="nothing">{t("error")}</p>}
      {saved.length > 0 && <ul className="cards" data-wait={busy || undefined}>
        {saved.map((s) => {
          const h = now.get(s.url);
          const shop = h?.shop ?? s.shop ?? new URL(s.url).hostname.replace(/^www\./, "");
          const change = h?.price != null && s.price !== null ? Math.round((h.price - s.price) * 1000) / 1000 : 0;
          const hit: Hit = h ?? { id: s.url, store: s.store, shop, title: s.title, url: s.url, image: s.image, price: s.price, was: null, original: null, region: "bahrain", used: false, inStock: true, before: null, checkedAt: null, tier: "match" };
          return <Card key={s.url} hit={{ ...hit, title: s.title, image: s.image, url: s.url, price: hit.price ?? s.price }} note={change ? t(change < 0 ? "wentDown" : "wentUp", { amount: `${short(Math.abs(change))} BHD` }) : undefined} />;
        })}
      </ul>}
      {saved.length < 4 && ideas}
    </>
  );
}
