"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Key } from "@/lib/i18n";
import { useSaved } from "@/hooks/useStored";
import { HeartIcon, ListIcon, ScanIcon, SearchIcon, UsedIcon } from "./Icons";
import { useLang } from "./Lang";
import { Mark } from "./Shell";

const TABS: { href: string; key: Key; icon: React.ReactNode; also?: string }[] = [
  { href: "/", key: "navSearch", icon: <SearchIcon />, also: "/search" },
  { href: "/used", key: "navUsed", icon: <UsedIcon /> },
  { href: "/scan", key: "navScan", icon: <ScanIcon /> },
  { href: "/list", key: "navList", icon: <ListIcon /> },
  { href: "/saved", key: "navSaved", icon: <HeartIcon /> },
];

export function Header() {
  const { lang, t } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [saved] = useSaved();
  const on = (tab: { href: string; also?: string }) => path === tab.href || path === tab.also;

  const switchLang = () => {
    document.cookie = `lang=${lang === "en" ? "ar" : "en"};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  };

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <Link href="/" className="brand"><Mark /><span>{t("brand")}</span></Link>
          <nav className="top-nav" aria-label={t("tagline")}>
            {[...TABS.slice(1), { href: "/stores", key: "navStores" as Key }].map((x) => (
              <Link key={x.href} href={x.href} aria-current={on(x) ? "page" : undefined}>
                {t(x.key)}
                {x.href === "/saved" && saved.length > 0 && <span className="count">{saved.length}</span>}
              </Link>
            ))}
          </nav>
          <button type="button" className="lang" lang={lang === "en" ? "ar" : "en"} onClick={switchLang}>{t("switchLang")}</button>
        </div>
      </header>
      <nav className="tabs" aria-label={t("tagline")}>
        {TABS.map((x) => (
          <Link key={x.href} href={x.href} aria-current={on(x) ? "page" : undefined} className={x.href === "/scan" ? "tab scan" : "tab"}>
            {x.icon}
            <span>{t(x.key)}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
