"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { forgetAll, keptNow } from "@/hooks/useStored";
import { KEPT } from "@/lib/legal";
import { useLang } from "./Lang";

/** Everything this site keeps in the browser, whether it is there now, and one button to delete it. */
export function Kept() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [now, setNow] = useState<Set<string> | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let here = true;
    void keptNow().then((names) => here && setNow(names));
    return () => {
      here = false;
    };
  }, []);
  const forget = async () => {
    await forgetAll();
    setNow(await keptNow());
    setGone(true);
    router.refresh();
  };
  return (
    <section className="kept" aria-label={t("keptHere")}>
      <ul>
        {KEPT.map((k) => (
          <li key={k.name} data-on={now?.has(k.name) || undefined}>
            <b>{k[lang][0]}</b>
            <span>{k[lang][1]}</span>
            <code dir="ltr">{k.name}</code>
            <span className="kept-now">{now && t(now.has(k.name) ? "keptNow" : "keptNot")}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" disabled={!now?.size} onClick={forget}>{t("deleteAll")}</button>
      <p role="status">{gone && t("deleted")}</p>
    </section>
  );
}
