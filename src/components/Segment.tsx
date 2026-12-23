"use client";

import { useLayoutEffect, useRef } from "react";

/** Where each row's capsule was last. A page can replace the row, and the capsule still slides from the old place. */
const last = new Map<string, { x: string; w: string }>();

/** A row of links. A capsule slides to the one at `at`. */
export function Segment({ at, label, className = "", children }: { at: number; label: string; className?: string; children: React.ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = nav.current!;
    const put = (x: string, w: string) => {
      el.style.setProperty("--x", x);
      el.style.setProperty("--w", w);
    };
    const place = (still: boolean) => {
      const item = el.querySelectorAll<HTMLElement>("a")[at];
      if (!item?.offsetWidth) return;
      el.toggleAttribute("data-still", still);
      const next = { x: `${item.offsetLeft}px`, w: `${item.offsetWidth}px` };
      put(next.x, next.w);
      last.set(label, next);
    };
    const before = last.get(label);
    if (before && !el.style.getPropertyValue("--x")) {
      el.toggleAttribute("data-still", true);
      put(before.x, before.w);
      void el.offsetWidth; // Drawn at the old place first.
    }
    place(!before);
    // The words change width when the font arrives or the language changes. That is not a move.
    let first = true;
    const watch = new ResizeObserver(() => {
      if (!first) place(true);
      first = false;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [at, label]);
  return <nav ref={nav} className={`segment ${className}`} data-on={at >= 0 || undefined} aria-label={label}>{children}</nav>;
}
