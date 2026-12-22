"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import type { Key } from "@/lib/i18n";
import { useSaved } from "@/hooks/useStored";
import { HeartIcon, ListIcon, ScanIcon, SearchIcon, UsedIcon } from "./Icons";
import { useLang } from "./Lang";
import { Mark } from "./Shell";

interface Tab { href: string; key: Key; icon?: React.ReactNode; also?: string }
const SEARCH: Tab = { href: "/", key: "navSearch", icon: <SearchIcon />, also: "/search" };
const USED: Tab = { href: "/used", key: "navUsed", icon: <UsedIcon /> };
const SCAN: Tab = { href: "/scan", key: "navScan", icon: <ScanIcon /> };
const LIST: Tab = { href: "/list", key: "navList", icon: <ListIcon /> };
const SAVED: Tab = { href: "/saved", key: "navSaved", icon: <HeartIcon /> };
const STORES: Tab = { href: "/stores", key: "navStores" };

const TOP = [SEARCH, USED, STORES, LIST, SAVED];
/** On phones Scan sits in the middle, where a thumb reaches it. */
const BOTTOM = [SEARCH, USED, SCAN, LIST, SAVED];

export function Header() {
  const { lang, t } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [saved] = useSaved();
  const on = (tab: Tab) => path === tab.href || path === tab.also || (tab.href !== "/" && path.startsWith(`${tab.href}/`));
  const count = saved.length > 0 && <span className="count">{saved.length}</span>;

  const switchLang = () => {
    document.cookie = `lang=${lang === "en" ? "ar" : "en"};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  };

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="glass top-in">
            <Link href="/" className="brand"><Mark /><span>{t("brand")}</span></Link>
            <TopLinks at={TOP.findIndex(on)} label={t("menu")}>
              {TOP.map((x) => (
                <Link key={x.href} href={x.href} aria-current={on(x) ? "page" : undefined}>{t(x.key)}{x === SAVED && count}</Link>
              ))}
            </TopLinks>
            <Link href={SCAN.href} className="top-scan" aria-current={on(SCAN) ? "page" : undefined}>{SCAN.icon}{t(SCAN.key)}</Link>
            <Link href={STORES.href} className="top-stores" aria-current={on(STORES) ? "page" : undefined}>{t(STORES.key)}</Link>
            <button type="button" className="lang" lang={lang === "en" ? "ar" : "en"} onClick={switchLang}>{t("switchLang")}</button>
          </div>
        </div>
      </header>
      <BottomBar at={BOTTOM.findIndex(on)} label={t("menu")} go={(n) => router.push(BOTTOM[n].href)}>
        {BOTTOM.map((x) => (
          <Link key={x.href} href={x.href} draggable={false} aria-current={on(x) ? "page" : undefined} className={x === SCAN ? "tab scan" : "tab"}>
            {x.icon}
            <span>{t(x.key)}</span>
            {x === SAVED && count}
          </Link>
        ))}
      </BottomBar>
    </>
  );
}

/** The links of the top menu. A light patch slides to the page you are on. */
function TopLinks({ at, label, children }: { at: number; label: string; children: React.ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = nav.current!;
    const place = () => {
      const link = el.querySelectorAll("a")[at];
      if (link) {
        el.style.setProperty("--x", `${link.offsetLeft}px`);
        el.style.setProperty("--w", `${link.offsetWidth}px`);
      }
    };
    place();
    // The words change width when the font arrives or the language changes.
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [at]);
  return <nav ref={nav} className="top-nav" data-on={at >= 0 || undefined} aria-label={label}>{children}</nav>;
}

/** The phone's menu. Tap a tab, or slide a finger along the bar and let go. */
function BottomBar({ at, label, go, children }: { at: number; label: string; go: (n: number) => void; children: React.ReactNode }) {
  const [held, setHeld] = useState<number | null>(null);
  const from = useRef<number | null>(null);
  const slid = useRef(false);
  const under = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const n = Math.floor(((e.clientX - box.left) / box.width) * 5);
    return Math.min(4, Math.max(0, document.documentElement.dir === "rtl" ? 4 - n : n));
  };
  const drop = () => {
    from.current = null;
    setHeld(null);
  };
  const now = held ?? at;
  return (
    <nav
      className="glass tabs"
      aria-label={label}
      data-on={now >= 0 || undefined}
      data-held={held !== null || undefined}
      style={{ "--at": Math.max(now, 0) } as React.CSSProperties}
      onPointerDown={(e) => {
        from.current = e.clientX;
        slid.current = false;
      }}
      onPointerMove={(e) => {
        if (from.current === null || (!slid.current && Math.abs(e.clientX - from.current) < 12)) return;
        if (!slid.current) e.currentTarget.setPointerCapture(e.pointerId);
        slid.current = true;
        setHeld(under(e));
      }}
      onPointerUp={(e) => {
        if (slid.current && under(e) !== at) go(under(e));
        drop();
      }}
      onPointerCancel={drop}
      onClickCapture={(e) => {
        // The end of a slide is not a tap on the tab where it began.
        if (!slid.current) return;
        e.preventDefault();
        e.stopPropagation();
        slid.current = false;
      }}
    >
      {children}
    </nav>
  );
}
