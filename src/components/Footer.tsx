"use client";

import Link from "next/link";
import { useLang } from "./Lang";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="wrap">
        <p>{t("footer")}</p>
        <Link href="/stores">{t("navStores")}</Link>
      </div>
    </footer>
  );
}
