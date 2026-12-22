// The page address lives after the # so that it works in a plain file. Previews that refuse address changes still work.
import { useSyncExternalStore } from "react";

const EVENT = "sadaf:go";
const fromAddress = () => (location.hash.startsWith("#/") ? location.hash.slice(1) : "/");
let route = fromAddress();
/** How the current page was reached, so the scroll position can follow. */
export const nav: { by: "link" | "same" | "back"; refresh: () => void } = { by: "link", refresh: () => {} };

export const here = () => route;
const tell = () => window.dispatchEvent(new Event(EVENT));

export function go(to: string, by: "link" | "same" = "link") {
  if (to === route) return;
  route = to;
  nav.by = by;
  try {
    history.pushState(null, "", `#${to}`);
  } catch {
    // The page changes, only the address does not.
  }
  tell();
}

window.addEventListener("popstate", () => {
  if (location.hash && !location.hash.startsWith("#/")) return;
  route = fromAddress();
  nav.by = "back";
  tell();
});

export const listen = (f: () => void) => {
  window.addEventListener(EVENT, f);
  return () => window.removeEventListener(EVENT, f);
};

export const redirect = (to: string) => {
  go(to);
  throw new Error("redirect");
};

export const notFound = () => redirect("/stores");

const router = { push: (to: string, o?: { scroll?: boolean }) => go(to, o?.scroll === false ? "same" : "link"), refresh: () => nav.refresh() };
export const useRouter = () => router;
export const usePathname = () => useSyncExternalStore(listen, () => here().split("?")[0]);
