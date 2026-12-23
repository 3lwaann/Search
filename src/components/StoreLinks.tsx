"use client";

import { useState } from "react";
import type { StoreLink } from "@/lib/server/query";
import { CheckIcon, PlusIcon } from "./Icons";
import { useLang } from "./Lang";

/** Stores we cannot read. A name opens the search there, the plus adds the price you found. */
export function StoreLinks({ links, onAdd }: { links: StoreLink[]; onAdd?: (store: StoreLink, price: number) => void }) {
  const { t } = useLang();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  if (!links.length) return null;
  return (
    <ul className="links">
      {links.map((s) => {
        if (onAdd && editing === s.id) {
          return (
            <li key={s.id}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const price = Number(value);
                  if (price > 0) onAdd(s, Math.round(price * 1000) / 1000);
                  setEditing(null);
                }}
              >
                <input autoFocus inputMode="decimal" enterKeyHint="done" aria-label={`${t("priceIn")}, ${s.name}`} placeholder={s.name} value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} onKeyDown={(e) => e.key === "Escape" && setEditing(null)} />
                <button type="submit" className="round" aria-label={`${t("addPrice")}, ${s.name}`}><CheckIcon /></button>
              </form>
            </li>
          );
        }
        return (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow"><bdi>{s.name}</bdi></a>
            {onAdd && <button type="button" className="round" aria-label={`${t("addPrice")}, ${s.name}`} title={t("addPrice")} onClick={() => { setEditing(s.id); setValue(""); }}><PlusIcon /></button>}
          </li>
        );
      })}
    </ul>
  );
}
