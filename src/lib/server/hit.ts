import { label } from "../label";
import { toBhd } from "../money";
import { isOld, postedDay } from "../posted";
import { STORE } from "../stores";
import type { Hit, Row } from "../types";

function earlier(row: Row): Hit["before"] {
  const last = row.h?.at(-1);
  if (!last || row.p === null || last[1] === row.p) return null;
  const price = toBhd(last[1], row.cur);
  return price === null ? null : { price, day: new Date(last[0] * 86_400_000).toISOString().slice(0, 10) };
}

export function toHit(row: Row, id: number): Hit {
  const store = STORE.get(row.s)!;
  const posted = postedDay(row);
  const bhd = row.p === null ? null : toBhd(row.p, row.cur);
  return {
    id: String(id),
    store: row.s,
    shop: store.name,
    title: label(row),
    url: row.u,
    image: row.i ?? null,
    price: bhd,
    was: row.o && bhd !== null ? toBhd(row.o, row.cur) : null,
    original: row.cur && row.p !== null ? { amount: row.p, currency: row.cur } : null,
    region: store.region,
    ...(store.region !== "bahrain" && store.country ? { country: store.country } : {}),
    used: row.x === 1,
    ...(posted !== null ? { posted: new Date(posted * 86_400_000).toISOString().slice(0, 7) } : {}),
    ...(isOld(row) ? { old: true as const } : {}),
    inStock: row.k !== 0,
    checkedAt: row.at ? new Date(row.at * 60_000).toISOString() : null,
    before: earlier(row),
    tier: "match",
  };
}
