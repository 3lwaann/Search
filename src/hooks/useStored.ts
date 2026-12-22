"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "sadaf:stored";
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<V>(key: string, fallback: V): V {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Private windows can refuse storage. The page still works, it just forgets.
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as V;
  let value = fallback;
  try {
    if (raw) value = JSON.parse(raw) as V;
  } catch {
    value = fallback;
  }
  cache.set(key, { raw, value });
  return value;
}

/** State kept in this browser and shared between components and tabs. The fallback must be a constant. */
export function useStored<V>(key: string, fallback: V): [V, (next: V) => void] {
  const value = useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      window.addEventListener(EVENT, notify);
      return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(EVENT, notify);
      };
    },
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback(
    (next: V) => {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        cache.set(key, { raw: null, value: next });
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}

export interface SavedItem {
  url: string;
  title: string;
  store: string;
  /** The store's name. Missing on items saved before December 2026. */
  shop?: string;
  image: string | null;
  price: number | null;
  savedAt: string;
}
export const NO_ITEMS: SavedItem[] = [];
export const useSaved = () => useStored<SavedItem[]>("sadaf.saved", NO_ITEMS);
