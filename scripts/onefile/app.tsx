import "@/app/fonts";
import "@/app/globals.css";
import { ViewTransition, addTransitionType, startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as barcode from "@/app/api/barcode/route";
import * as check from "@/app/api/check/route";
import * as read from "@/app/api/read/route";
import * as searchApi from "@/app/api/search/route";
import * as suggest from "@/app/api/suggest/route";
import CookiesPage from "@/app/cookies/page";
import ListPage from "@/app/list/page";
import Home from "@/app/page";
import PrivacyPage from "@/app/privacy/page";
import SavedPage from "@/app/saved/page";
import ScanPage from "@/app/scan/page";
import SearchPage from "@/app/search/page";
import StorePage from "@/app/stores/[id]/page";
import StoresPage from "@/app/stores/page";
import TermsPage from "@/app/terms/page";
import UsedPage from "@/app/used/page";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LangProvider } from "@/components/Lang";
import { translator, type Lang } from "@/lib/i18n";
import { getIndex } from "@/lib/server/catalog";
import { home } from "@/lib/server/home";
import { unpacked } from "./packed";
import { getLang } from "./swap/lang";
import { here, listen, nav } from "./swap/navigation";
import { setCatalogText } from "./swap/node";

type Page = (p: { searchParams: Promise<Record<string, string>> }) => Promise<React.ReactNode>;
const PAGES: Record<string, Page> = { "/": Home, "/search": SearchPage, "/used": UsedPage, "/list": ListPage, "/saved": SavedPage, "/scan": ScanPage, "/stores": StoresPage, "/privacy": PrivacyPage, "/cookies": CookiesPage, "/terms": TermsPage };

// The site's own API answers inside the page.
const API: Record<string, (req: Request) => Response | Promise<Response>> = {
  "/api/search": searchApi.GET,
  "/api/suggest": suggest.GET,
  "/api/barcode": barcode.GET,
  "/api/read": read.POST,
  "/api/check": check.POST,
};
const web = window.fetch.bind(window);
window.fetch = async (to, init) => {
  if (typeof to !== "string" || !to.startsWith("/api/")) return web(to, init);
  const { signal, ...rest } = init ?? {};
  const res = await API[to.split("?")[0]](new Request(`https://in.this.page${to}`, rest));
  signal?.throwIfAborted();
  return res;
};

interface View { lang: Lang; page: React.ReactNode }

async function view(): Promise<View> {
  const [path, params] = here().split("?");
  const { lang } = await getLang();
  const searchParams = Promise.resolve(Object.fromEntries(new URLSearchParams(params)));
  const store = /^\/stores\/([a-z0-9-]+)$/.exec(path)?.[1];
  const page = await (store ? StorePage({ params: Promise.resolve({ id: store }), searchParams }) : (PAGES[path] ?? Home)({ searchParams }));
  return { lang, page };
}

const places = new Map<string, number>();

function App({ first }: { first: View }) {
  const [now, setNow] = useState(first);
  const scroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (scroll.current !== null) window.scrollTo(0, scroll.current);
    scroll.current = null;
  }, [now]);
  useEffect(() => {
    let at = here();
    const show = async () => {
      const to = here();
      const by = nav.by;
      try {
        const next = await view();
        if (to !== here()) return;
        // The same search with another filter: only the list moves.
        const search = (x: string) => `${x.split("?")[0]} ${new URLSearchParams(x.split("?")[1]).get("q")}`;
        const filter = at !== to && to.includes("q=") && search(at) === search(to);
        at = to;
        if (by !== "same") scroll.current = by === "back" ? (places.get(to) ?? 0) : 0;
        // As a transition, so that the photos and the search box can fly to their new place.
        startTransition(() => {
          if (filter) addTransitionType("filter");
          setNow(next);
        });
        nav.shown();
      } catch (e) {
        if ((e as Error).message !== "redirect") throw e;
      }
    };
    const remember = () => places.set(at, window.scrollY);
    nav.refresh = () => {
      nav.by = "same";
      void show();
    };
    const stop = listen(() => void show());
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      stop();
      window.removeEventListener("scroll", remember);
    };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = now.lang;
    document.documentElement.dir = now.lang === "ar" ? "rtl" : "ltr";
  }, [now.lang]);
  const t = translator(now.lang);
  return (
    <LangProvider lang={now.lang}>
      <a className="skip" href="#main">{t("skip")}</a>
      <Header />
      <main id="main"><ViewTransition default={{ default: "page", filter: "none" }}>{now.page}</ViewTransition></main>
      <Footer />
    </LangProvider>
  );
}

// Previews in a locked frame refuse to send forms, even forms that a script handles. So the page tells the script itself.
const send = (e: Event, form: HTMLFormElement | null | undefined) => {
  if (!form) return;
  e.preventDefault();
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
};
document.addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>("button[type=submit]");
  if (button && !button.disabled) send(e, button.form);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && e.target instanceof HTMLInputElement) send(e, e.target.form);
});

async function open() {
  try {
    history.scrollRestoration = "manual";
  } catch {
    // Not allowed in some previews.
  }
  setCatalogText(await unpacked("prices"));
  // Let the opening screen show before the heavy work.
  await new Promise((r) => setTimeout(r, 30));
  getIndex();
  setCatalogText("");
  home();
  const first = await view().catch(() => view());
  createRoot(document.getElementById("app")!).render(<App first={first} />);
}

open().catch((e: Error) => {
  document.getElementById("opening")!.textContent = `This browser could not open the prices (${e.message}). Try the newest Chrome, Edge, Safari or Firefox.`;
});
