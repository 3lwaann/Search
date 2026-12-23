"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronIcon } from "./Icons";
import { useLang } from "./Lang";

/** A row that slides sideways: by finger, by trackpad, or with the two buttons on a computer. */
export function Shelf({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  const { t } = useLang();
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  useEffect(() => {
    const el = row.current!;
    const look = () => {
      // Arabic scrolls to the left, and the browser counts that below zero.
      const at = Math.abs(el.scrollLeft);
      setEnds({ start: at < 8, end: at + el.clientWidth > el.scrollWidth - 8 });
    };
    look();
    el.addEventListener("scroll", look, { passive: true });
    const watch = new ResizeObserver(look);
    watch.observe(el);
    return () => {
      el.removeEventListener("scroll", look);
      watch.disconnect();
    };
  }, []);
  const go = (way: 1 | -1) => {
    const el = row.current!;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: way * rtl * el.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section className={`shelf ${className}`} aria-label={label}>
      <ul ref={row}>{children}</ul>
      <button type="button" className="round shelf-btn back" aria-label={t("previous")} disabled={ends.start} onClick={() => go(-1)}><ChevronIcon /></button>
      <button type="button" className="round shelf-btn" aria-label={t("next")} disabled={ends.end} onClick={() => go(1)}><ChevronIcon /></button>
    </section>
  );
}
