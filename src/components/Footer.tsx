"use client";

import Link from "next/link";
import { useLang } from "./Lang";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="wrap">
        <p>{t("footer")}</p>
        <ul>
          <li><Link href="/stores">{t("storesTitle")}</Link></li>
          <li><Link href="/list">{t("listTitle")}</Link></li>
          <li><Link href="/used">{t("usedTitle")}</Link></li>
        </ul>
      </div>
    </footer>
  );
}
