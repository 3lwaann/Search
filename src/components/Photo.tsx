"use client";

import { useCallback, useState } from "react";
import { STORE } from "@/lib/stores";

/** A product photo from the store's own site. Falls back to the store's initial when the photo fails. */
export function Photo({ src, store, eager = false }: { src: string | null; store: string; eager?: boolean }) {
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
        <span aria-hidden="true">{(STORE.get(store)?.name ?? "?").charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
