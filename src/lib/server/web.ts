// Opens store pages. Plain HTTPS, one honest name, no browser disguise.

import http from "node:http";
import https from "node:https";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import { allowed, parseRobots, type Robots } from "../robots";
import { AGENT } from "./agent";

export interface Page {
  status: number;
  body: string;
  headers: http.IncomingHttpHeaders;
  /** The address that answered, after any redirects */
  url: string;
}

export class PageError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

const MAX_BYTES = 40_000_000;

function once(url: string, timeoutMs: number): Promise<Page> {
  return new Promise((resolve, reject) => {
    const req = (url.startsWith("https:") ? https : http).get(
      url,
      { headers: { "User-Agent": AGENT, Accept: "*/*", "Accept-Encoding": "gzip, br" } },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) req.destroy(new PageError(`Too large: ${url}`));
          else chunks.push(c);
        });
        res.on("error", reject);
        res.on("end", () => {
          clearTimeout(timer);
          try {
            let buf = Buffer.concat(chunks);
            const encoding = res.headers["content-encoding"];
            if (encoding === "br") buf = brotliDecompressSync(buf);
            else if (encoding === "gzip") buf = gunzipSync(buf);
            else if (encoding === "deflate") buf = inflateSync(buf);
            if (buf[0] === 0x1f && buf[1] === 0x8b) buf = gunzipSync(buf);
            resolve({ status: res.statusCode ?? 0, body: buf.toString("utf8"), headers: res.headers, url });
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    const timer = setTimeout(() => req.destroy(new PageError(`Timed out: ${url}`)), timeoutMs);
    req.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}

/** Follows redirects, but only inside the same site. */
export async function open(url: string, timeoutMs = 45_000): Promise<Page> {
  let at = url;
  const site = new URL(url).hostname.split(".").slice(-2).join(".");
  for (let hop = 0; hop < 4; hop++) {
    const page = await once(at, timeoutMs);
    const next = page.status >= 300 && page.status < 400 ? page.headers.location : undefined;
    if (!next) return page;
    at = new URL(next, at).href;
    if (!new URL(at).hostname.endsWith(site)) throw new PageError(`Left the site: ${at}`);
  }
  throw new PageError(`Too many redirects: ${url}`);
}

const robots = new Map<string, Promise<Robots>>();

export function rulesFor(origin: string): Promise<Robots> {
  let r = robots.get(origin);
  if (!r) {
    r = open(`${origin}/robots.txt`, 15_000).then(({ status, body }) => {
      // Amazon storage answers 403 with this body when the file simply does not exist.
      const missing = status === 404 || (status === 403 && body.includes("<Code>AccessDenied</Code>"));
      if (missing) return { rules: [], delaySeconds: 0 };
      if (status !== 200) throw new PageError(`${origin} did not share its crawl rules`, status);
      return parseRobots(body, AGENT);
    });
    r.catch(() => robots.delete(origin));
    robots.set(origin, r);
  }
  return r;
}

export async function openAllowed(url: string, timeoutMs?: number): Promise<Page> {
  if (!allowed(await rulesFor(new URL(url).origin), url)) throw new PageError(`robots.txt does not allow ${url}`, 403);
  const page = await open(url, timeoutMs);
  if (page.status !== 200) throw new PageError(`${page.status} ${url}`, page.status);
  return page;
}
