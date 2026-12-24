"use client";

import Link from "next/link";
import { useRef, useState, ViewTransition } from "react";
import type { Model } from "@/lib/server/home";
import { tick } from "@/lib/fly";
import { itemName } from "@/lib/text";
import { ChevronIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price, RollingPrice } from "./Price";

/** The front page opens on one product and what the stores ask for it today. Another product changes the light, the photo and the prices. */
export function Stage({ models, children }: { models: Model[]; children: React.ReactNode }) {
  const { t } = useLang();
  const [at, setAt] = useState(0);
  const stage = useRef<HTMLElement>(null);
  const now = models[at];
  const [best, ...others] = now.offers;
  return (
    <section
      ref={stage}
      className="stage"
      style={{ "--tint": now.tint } as React.CSSProperties}
      // The product leans a little toward the mouse. A finger never moves it.
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        stage.current!.style.setProperty("--lx", `${((e.clientX / innerWidth - 0.5) * 22).toFixed(1)}px`);
        stage.current!.style.setProperty("--ly", `${((e.clientY / innerHeight - 0.5) * 14).toFixed(1)}px`);
      }}
    >
      <div className="wrap">
        <div className="say">{children}</div>
        <Link href={`/search?q=${encodeURIComponent(now.q)}`} className="show" prefetch={false}>
          <span className="layers">
            {models.map((m, i) => (
              <span key={m.q} className="layer" data-on={i === at || undefined}>
                <ViewTransition name={itemName(m.q)} share="fly" default="none"><Photo src={m.src} box={m.box} width={1000} eager={i === 0} /></ViewTransition>
              </span>
            ))}
          </span>
          <span className="asks">
            <span className="ask-go" aria-hidden="true"><ChevronIcon /></span>
            <span className="ask-best">
              <span className="ask-name"><bdi>{now.name}</bdi></span>
              {best && <RollingPrice value={best.price} />}
              {best && <bdi className="ask-shop">{best.shop}</bdi>}
            </span>
            {others.length > 0 && (
              <span className="ask-more">
                {others.map((o) => (<span key={o.shop}><bdi>{o.shop}</bdi><Price value={o.price} /></span>))}
              </span>
            )}
          </span>
        </Link>
        <div className="picks" role="group" aria-label={t("tryThese")}>
          {models.map((m, i) => (
            <button key={m.q} type="button" aria-pressed={i === at} onClick={() => { tick(); setAt(i); }}>
              <Photo src={m.src} box={m.box} width={200} eager />
              <span><bdi>{m.name}</bdi>{m.price !== null && <Price value={m.price} />}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
