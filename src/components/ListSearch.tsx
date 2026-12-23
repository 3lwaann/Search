"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStored } from "@/hooks/useStored";
import type { Payload } from "@/lib/server/query";
import { pretty } from "@/lib/text";
import type { Hit } from "@/lib/types";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price, RollingPrice } from "./Price";

interface Line {
  q: string;
  state: "loading" | "done" | "error";
  best?: Hit;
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
    setFound(all.map((q) => ({ q, state: "loading" })));
    await Promise.all(
      all.map(async (q, i) => {
        let line: Line = { q, state: "error" };
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&stock=1`);
          if (res.ok) {
            const { hits } = (await res.json()) as Payload;
            line = { q, state: "done", best: hits[0] };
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
        <textarea id="items" rows={found.length ? 1 : 8} data-short={found.length > 0 || undefined} dir="auto" value={text} placeholder={t("listPlaceholder")} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn" type="submit" disabled={!lines(text).length}>{t("listButton")}</button>
      </form>
      <div aria-live="polite">
        {ready.length > 0 && (
          <div className="total">
            <RollingPrice value={total} />
            <p>{t("listStores", { n: storeCount })}</p>
            {missing.length > 0 && <p>{t("listMissing", { items: missing.map(pretty).join(", ") })}</p>}
            <button type="button" className="btn soft share" onClick={share}>{t(copied ? "copied" : "share")}</button>
          </div>
        )}
        <ul className="plan">
          {found.map((f) => (
            <li key={f.q} data-wait={f.state === "loading" || undefined}>
              <Link href={`/search?q=${encodeURIComponent(f.q)}`}>
                <Photo src={f.best?.image ?? null} width={240} />
                <span className="plan-main"><b dir="auto">{f.best?.title ?? pretty(f.q)}</b><span>{f.best ? <bdi>{f.best.shop}</bdi> : f.state === "loading" ? "\u00a0" : f.state === "error" ? t("error") : t("noneTitle", { q: pretty(f.q) })}</span></span>
                {f.best && <Price value={f.best.price!} />}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
