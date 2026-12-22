import { getIndex, suggest } from "@/lib/server/catalog";
import { limited, tooMany } from "@/lib/server/limit";
import { readQuery } from "@/lib/server/query";

export async function GET(req: Request) {
  if (limited(req, "suggest", 240)) return tooMany();
  const q = readQuery(Object.fromEntries(new URL(req.url).searchParams));
  return Response.json(q.length < 2 ? [] : suggest(getIndex(), q), { headers: { "Cache-Control": "public, max-age=300" } });
}
