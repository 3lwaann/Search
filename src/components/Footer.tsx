"use client";

import Link from "next/link";
import { useLang } from "./Lang";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="wrap">
        <p>{t("footer")}</p>
        <nav aria-label={t("about")}>
          <Link href="/stores">{t("navStores")}</Link>
          <Link href="/privacy">{t("privacy")}</Link>
          <Link href="/cookies">{t("cookies")}</Link>
          <Link href="/terms">{t("terms")}</Link>
        </nav>
      </div>
    </footer>
  );
}
