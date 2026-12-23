"use client";

import { useCallback, useState } from "react";
import { GRID, inSquare, measure, type Look } from "@/lib/photo";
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

/** A small copy of the photo, looked at once. */
function lookAt(img: HTMLImageElement): Look | null {
  const c = document.createElement("canvas");
  c.width = c.height = GRID;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, GRID, GRID);
  g.imageSmoothingQuality = "medium";
  g.drawImage(img, 0, 0, GRID, GRID);
  return measure(g.getImageData(0, 0, GRID, GRID).data);
}

/** A product photo from the store's own site. Shows the shell when there is none. `box` says where the product is inside the photo, so all of them can be shown at one size. */
export function Photo({ src, eager = false, width = 600, box }: { src: string | null; eager?: boolean; width?: number; box?: number[] }) {
  const [state, setState] = useState<"" | "on" | "failed">("");
  const [seen, setSeen] = useState<{ edge: string; box?: number[]; ratio: number } | null>(null);
  const [plain, setPlain] = useState(false);
  const read = !!src && readable(src) && !plain;
  const look = useCallback((img: HTMLImageElement) => {
    // A server that no longer lets us read a photo may still show it.
    if (img.naturalWidth === 0) return img.crossOrigin ? setPlain(true) : setState("failed");
    try {
      const found = img.crossOrigin && !box ? lookAt(img) : null;
      if (found) {
        const ratio = img.naturalWidth / img.naturalHeight;
        setSeen({ edge: found.edge, box: found.box && inSquare(found.box, ratio), ratio });
      }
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
  const edge = seen?.edge;
  const part = box ?? seen?.box;
  let place: React.CSSProperties | undefined;
  if (part) {
    const [x, y, w, h] = part;
    // A photo with a coloured background fades into the tile at its own edges.
    const gap = seen ? { "--gx": Math.max(0, 0.5 - seen.ratio / 2), "--gy": Math.max(0, 0.5 - 0.5 / seen.ratio) } : undefined;
    place = { ...gap, "--w": w, "--h": h, transform: `translate(${((0.5 - x - w / 2) * 100).toFixed(1)}%, ${((0.5 - y - h / 2) * 100).toFixed(1)}%)` } as React.CSSProperties;
  }
  return (
    <span className={["photo", (eager || state) && "on", part && "cut", seen?.box && "sized", edge && (edge === "full" ? "full" : "plain")].filter(Boolean).join(" ")} style={edge && edge !== "full" ? { background: edge } : undefined}>
      {/* The photos live on dozens of store servers, so the image optimiser would cost money for nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={first} src={sized(src, width)} key={plain ? "plain" : "read"} crossOrigin={read ? "anonymous" : undefined} style={place} alt="" loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onLoad={(e) => look(e.currentTarget)} onError={(e) => look(e.currentTarget)} />
    </span>
  );
}
