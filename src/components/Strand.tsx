"use client";

import { useState } from "react";
import type { Pearl } from "@/lib/server/query";
import { formatBhd } from "@/lib/money";
import { STORE } from "@/lib/stores";
import { useLang } from "./Lang";

/** Every price as a pearl on a string. Left is cheap, right is dear, and the cheapest one is lit. */
export function Strand({ pearls, onPick }: { pearls: Pearl[]; onPick: (id: string) => void }) {
  const { t } = useLang();
  const [over, setOver] = useState<Pearl | null>(null);
  if (pearls.length < 3) return null;
  const min = pearls[0].price;
  const max = pearls.at(-1)!.price;
  if (max === min) return null;
  // A few very dear items would squash everything else, so a wide range uses a log scale.
  const scale = max / min > 6 ? Math.log : (v: number) => v;
  const at = (v: number) => (scale(v) - scale(min)) / (scale(max) - scale(min));
  const sag = (x: number) => 4 * x * (1 - x);

  return (
    <div className="strand" role="img" aria-label={`${t("strandLabel")}: ${formatBhd(min)} - ${formatBhd(max)} BHD`} dir="ltr" onMouseLeave={() => setOver(null)}>
      <div className="string">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 200 100 0" /></svg>
        {[...pearls].reverse().map((p) => {
          const x = at(p.price);
          return (
            <span
              key={p.id}
              className={p.id === pearls[0].id ? "pearl first" : "pearl"}
              style={{ left: `${x * 100}%`, top: `${sag(x) * 100}%` }}
              onMouseEnter={() => setOver(p)}
              onClick={() => onPick(p.id)}
            />
          );
        })}
        {over && (
          <span className="tip" style={{ left: `clamp(70px, ${at(over.price) * 100}%, calc(100% - 70px))`, top: `${sag(at(over.price)) * 100}%` }}>
            <b>{formatBhd(over.price)}</b> {STORE.get(over.store)?.name}
          </span>
        )}
      </div>
      <div className="ends" aria-hidden="true"><span>{formatBhd(min)}</span><span>{formatBhd(max)}</span></div>
    </div>
  );
}
