import { limited, tooMany } from "@/lib/server/limit";
import { payload, readFilters, readQuery } from "@/lib/server/query";

export async function GET(req: Request) {
  if (limited(req, "search", 90)) return tooMany();
  const p = Object.fromEntries(new URL(req.url).searchParams);
  const offset = Math.min(5000, Math.max(0, Number(p.offset) || 0));
  return Response.json(payload(readQuery(p), readFilters(p), offset));
}
