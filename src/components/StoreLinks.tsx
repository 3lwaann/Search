"use client";

import { useState } from "react";
import type { StoreLink } from "@/lib/server/query";
import { useLang } from "./Lang";

export function StoreLinks({ links, q, onAdd }: { links: StoreLink[]; q: string; onAdd?: (store: StoreLink, price: number) => void }) {
  const { lang, t } = useLang();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  if (!links.length) return null;
  const close = () => {
    setEditing(null);
    setValue("");
  };
  return (
    <ul className="links">
      {links.map((s) => {
        const { id, url } = s;
        return (
          <li key={id}>
            <a href={url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${s.name}: ${q}`}>
              <b><bdi>{s.name}</bdi></b>
              <span>{lang === "ar" ? s.sellsAr : s.sells}</span>
            </a>
            {onAdd &&
              (editing === id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const price = Number(value);
                    if (price > 0) {
                      onAdd(s, Math.round(price * 1000) / 1000);
                      close();
                    }
                  }}
                >
                  <input autoFocus inputMode="decimal" aria-label={`${t("priceIn")}, ${s.name}`} placeholder="0.000" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} onKeyDown={(e) => e.key === "Escape" && close()} />
                  <button type="submit" className="btn small">{t("addPrice")}</button>
                </form>
              ) : (
                <button type="button" className="text-btn" onClick={() => { setEditing(id); setValue(""); }}>{t("addPrice")}</button>
              ))}
          </li>
        );
      })}
    </ul>
  );
}
