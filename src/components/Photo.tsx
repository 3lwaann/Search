"use client";

import { useCallback, useState } from "react";
import { Mark } from "./Mark";

/** A product photo from the store's own site. Shows the shell when there is none. */
export function Photo({ src, eager = false }: { src: string | null; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  // A photo can fail before this code is running, so look at its state once as well.
  const look = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  const none = !src || failed;
  return (
    <span className={none ? "photo blank" : "photo"}>
      {!none ? (
        // The photos live on dozens of store servers, so the image optimiser would cost money for nothing.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={look} src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : (
        <Mark plain />
      )}
    </span>
  );
}
