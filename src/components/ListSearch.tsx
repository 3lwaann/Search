"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStored } from "@/hooks/useStored";
import { formatBhd } from "@/lib/money";
import type { Payload } from "@/lib/server/query";
import { STORE } from "@/lib/stores";
import type { Hit } from "@/lib/types";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price } from "./Price";

interface Line {
  q: string;
  state: "loading" | "done" | "error";
  best?: Hit;
  others: Hit[];
}

const lines = (text: string) => [...new Set(text.split(/\n/).map((l) => l.replace(/^[\s\-*•\d.)]+(?=[^\d\s])/, "").trim()).filter(Boolean))].slice(0, 25);

export function ListSearch({ initial }: { initial: string }) {
  const { t } = useLang();
  const [kept, setKept] = useStored("sadaf.list", "");
  const [draft, setDraft] = useState<string | null>(initial || null);
  const text = draft ?? kept;
  const [found, setFound] = useState<Line[]>([]);
  const [copied, setCopied] = useState(false);
  const run = useRef(0);

  const search = async (all: string[]) => {
    const id = ++run.current;
    setFound(all.map((q) => ({ q, state: "loading", others: [] })));
    await Promise.all(
      all.map(async (q, i) => {
        let line: Line = { q, state: "error", others: [] };
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&stock=1`);
          if (res.ok) {
            const { hits } = (await res.json()) as Payload;
            const others: Hit[] = [];
            for (const h of hits.slice(1)) if (h.store !== hits[0].store && !others.some((o) => o.store === h.store)) others.push(h);
            line = { q, state: "done", best: hits[0], others: others.slice(0, 3) };
          }
        } catch {
          // Shown as an error on this line only.
        }
        if (id === run.current) setFound((f) => f.map((x, n) => (n === i ? line : x)));
      }),
    );
  };

  // A list sent over from the scanner is searched straight away.
  useEffect(() => {
    if (!initial) return;
    const start = setTimeout(() => void search(lines(initial)), 0);
    return () => clearTimeout(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const share = async () => {
    const url = `${location.origin}/list?items=${encodeURIComponent(found.map((f) => f.q).join("\n"))}`;
    if (navigator.share) return navigator.share({ url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => setCopied(true)).catch(() => {});
  };

  const ready = found.filter((f) => f.best);
  const total = ready.reduce((n, f) => n + f.best!.price!, 0);
  const missing = found.filter((f) => f.state !== "loading" && !f.best).map((f) => f.q);
  const storeCount = new Set(ready.map((f) => f.best!.store)).size;

  return (
    <div className="list-page">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setKept(text);
          void search(lines(text));
        }}
      >
        <label className="sr" htmlFor="items">{t("listTitle")}</label>
        <textarea id="items" rows={8} dir="auto" value={text} placeholder={t("listPlaceholder")} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn" type="submit" disabled={!lines(text).length}>{t("listButton")}</button>
      </form>
      <div aria-live="polite">
        {ready.length > 0 && (
          <div className="total">
            <p>{t("listTotal")}</p>
            <Price value={total} />
            <p>{t("listStores", { n: storeCount })}</p>
            {missing.length > 0 && <p>{t("listMissing", { items: missing.join(", ") })}</p>}
            <button type="button" className="text-btn" onClick={share}>{t(copied ? "copied" : "share")}</button>
          </div>
        )}
        <ul className="rows">
          {found.map((f) => (
            <li key={f.q} className="row plan">
              <Photo src={f.best?.image ?? null} store={f.best?.store ?? ""} />
              <div className="row-main">
                <Link className="row-title" dir="auto" href={`/search?q=${encodeURIComponent(f.q)}`}>{f.q}</Link>
                {f.best ? (
                  <>
                    <p className="row-meta"><a href={f.best.url} target="_blank" rel="noopener noreferrer nofollow" dir="auto">{f.best.title}</a></p>
                    <p className="row-meta"><b>{STORE.get(f.best.store)?.name}</b>{f.others.map((o) => (<span key={o.id}>{STORE.get(o.store)?.name} <bdi>{formatBhd(o.price!)}</bdi></span>))}</p>
                  </>
                ) : (
                  <p className="row-meta">{f.state === "loading" ? "\u00a0" : f.state === "error" ? t("error") : t("noneTitle", { q: f.q })}</p>
                )}
              </div>
              <div className="row-price">{f.best && <Price value={f.best.price!} />}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
