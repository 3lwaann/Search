import { getIndex } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";

const cache = new Map<string, string | null>();

async function json(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "SadafBot/0.1 (price search)" } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 110) : "");

/** Looks a barcode up in free, open product databases. */
async function lookup(code: string): Promise<string | null> {
  const upc = await json(`https://api.upcitemdb.com/prod/trial/lookup?upc=${code}`);
  const item = (upc?.items as Record<string, unknown>[] | undefined)?.[0];
  if (clean(item?.title)) return clean(item!.title);
  for (const host of ["world.openfoodfacts.org", "world.openbeautyfacts.org", "world.openproductsfacts.org"]) {
    const p = (await json(`https://${host}/api/v2/product/${code}?fields=product_name,brands,quantity`))?.product as Record<string, unknown> | undefined;
    const name = [clean(p?.brands).split(",")[0], clean(p?.product_name), clean(p?.quantity)].filter(Boolean).join(" ");
    if (clean(p?.product_name)) return name;
  }
  return null;
}

export async function GET(req: Request) {
  if (limited(req, "barcode", 20)) return tooMany();
  const code = new URL(req.url).searchParams.get("code") ?? "";
  if (!/^\d{8,14}$/.test(code)) return Response.json({ error: "Not a product barcode." }, { status: 400 });
  const ix = getIndex();
  const own = ix.codes.get(code.replace(/^0+(?=\d{12}$)/, ""));
  if (own !== undefined) return Response.json({ code, name: ix.rows[own].t });
  if (!cache.has(code)) {
    const name = await lookup(code);
    if (cache.size > 5000) cache.clear();
    if (name) cache.set(code, name);
    return Response.json({ code, name });
  }
  return Response.json({ code, name: cache.get(code) });
}
