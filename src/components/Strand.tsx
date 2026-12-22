"use client";

import { useState } from "react";
import type { Pearl } from "@/lib/server/query";
import { formatBhd } from "@/lib/money";
import { useLang } from "./Lang";

/** Every price as a pearl on a string, from the cheapest to the dearest. `edge` keeps free string at both ends, for a string that runs off the screen. */
export function Strand({ pearls, onPick, edge = 0, ends = true }: { pearls: Pearl[]; onPick?: (id: string) => void; edge?: number; ends?: boolean }) {
  const { lang, t } = useLang();
  const [over, setOver] = useState<Pearl | null>(null);
  if (pearls.length < 3) return null;
  const min = pearls[0].price;
  const max = pearls.at(-1)!.price;
  if (max === min) return null;
  // A few very dear items would squash everything else, so a wide range uses a log scale.
  const scale = max / min > 6 ? Math.log : (v: number) => v;
  /** Where a price hangs. Arabic is read from the right, so cheap is on the right there. */
  const spot = (v: number) => {
    const along = edge + ((scale(v) - scale(min)) / (scale(max) - scale(min))) * (1 - 2 * edge);
    const x = lang === "ar" ? 1 - along : along;
    return { "--x": x.toFixed(4), "--y": (4 * x * (1 - x)).toFixed(4) } as React.CSSProperties;
  };

  return (
    <div className="strand" role="img" aria-label={`${t("strandLabel")}: ${formatBhd(min)} - ${formatBhd(max)} BHD`} onMouseLeave={() => setOver(null)}>
      <div className="string" dir="ltr">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 200 100 0" /></svg>
        {[...pearls].reverse().map((p) => (
          <span key={p.id} className={p.id === pearls[0].id ? "pearl first" : "pearl"} style={spot(p.price)} onMouseEnter={() => setOver(p)} onClick={() => onPick?.(p.id)} />
        ))}
        {over && <span className="tip" style={{ ...spot(over.price), left: "clamp(90px, calc(var(--x) * 100%), calc(100% - 90px))" } as React.CSSProperties}><b>{formatBhd(over.price)}</b> {over.shop}</span>}
      </div>
      {ends && <div className="ends" aria-hidden="true"><span>{formatBhd(min)}</span><span>{formatBhd(max)}</span></div>}
    </div>
  );
}
