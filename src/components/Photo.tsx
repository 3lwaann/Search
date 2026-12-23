"use client";

import { useCallback, useState } from "react";
import { Mark } from "./Mark";

/** Shopify's photo server makes any size. */
const flexible = (src: string) => src.startsWith("https://cdn.shopify.com/");
/** These let a page look at the pixels, so the tile can take the colour of the photo. */
const readable = (src: string) => flexible(src) || src.startsWith("https://www.ikea.com/");

function sized(src: string, width: number): string {
  if (!flexible(src)) return src;
  const u = new URL(src);
  u.searchParams.set("width", String(width));
  return u.href;
}

/** How the edge of a photo looks: "" on white, a colour when it is one plain colour, "full" when the picture runs to the edge, like a model or a room. */
function edgeOf(img: HTMLImageElement): string {
  const n = 24;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return "";
  g.fillStyle = "#fff";
  g.fillRect(0, 0, n, n);
  g.drawImage(img, 0, 0, n, n);
  const { data } = g.getImageData(0, 0, n, n);
  const edge: number[][] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (x > 0 && y > 0 && x < n - 1 && y < n - 1) continue;
      const p = (y * n + x) * 4;
      edge.push([data[p], data[p + 1], data[p + 2]]);
    }
  const middle = [0, 1, 2].map((i) => edge.map((e) => e[i]).sort((a, b) => a - b)[edge.length >> 1]);
  const same = edge.filter((e) => e.every((v, i) => Math.abs(v - middle[i]) < 9)).length / edge.length;
  // A tall door on white touches the top and the bottom, but its corners are white.
  const white = (x: number, y: number) => data.slice((y * n + x) * 4, (y * n + x) * 4 + 3).every((v) => v > 246);
  if (same < 0.72) return white(0, 0) && white(n - 1, 0) && white(0, n - 1) && white(n - 1, n - 1) ? "" : "full";
  return Math.min(...middle) > 249 ? "" : `rgb(${middle.join(" ")})`;
}

/** A product photo from the store's own site. Shows the shell when there is none. `box` says where the product is inside the photo, so all of them can be shown at one size. */
export function Photo({ src, eager = false, width = 600, box }: { src: string | null; eager?: boolean; width?: number; box?: number[] }) {
  const [state, setState] = useState<"" | "on" | "failed">("");
  const [edge, setEdge] = useState("");
  const [plain, setPlain] = useState(false);
  const read = !!src && readable(src) && !plain;
  const look = useCallback((img: HTMLImageElement) => {
    // A server that no longer lets us read a photo may still show it.
    if (img.naturalWidth === 0) return img.crossOrigin ? setPlain(true) : setState("failed");
    try {
      if (img.crossOrigin && !box) setEdge(edgeOf(img));
    } catch {
      // The pixels are not ours to read. The photo is still fine to show.
    }
    setState("on");
  }, [box]);
  // A photo can load or fail before this code is running, so look at its state once as well.
  const first = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) look(img);
  }, [look]);

  if (!src || state === "failed") return <span className="photo blank"><Mark /></span>;
  let place: React.CSSProperties | undefined;
  if (box) {
    const [x, y, w, h] = box;
    place = { "--w": w, "--h": h, transform: `translate(${((0.5 - x - w / 2) * 100).toFixed(1)}%, ${((0.5 - y - h / 2) * 100).toFixed(1)}%)` } as React.CSSProperties;
  }
  return (
    <span className={["photo", (eager || state) && "on", box && "cut", edge && (edge === "full" ? "full" : "plain")].filter(Boolean).join(" ")} style={edge && edge !== "full" ? { background: edge } : undefined}>
      {/* The photos live on dozens of store servers, so the image optimiser would cost money for nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={first} src={sized(src, width)} key={plain ? "plain" : "read"} crossOrigin={read ? "anonymous" : undefined} style={place} alt="" loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onLoad={(e) => look(e.currentTarget)} onError={(e) => look(e.currentTarget)} />
    </span>
  );
}
