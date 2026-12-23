"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ViewTransition, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { Suggestion } from "@/app/api/suggest/route";
import { useStored } from "@/hooks/useStored";
import { pretty } from "@/lib/text";
import { CloseIcon, MicIcon, ScanIcon, SearchIcon } from "./Icons";
import { useLang } from "./Lang";
import { Photo } from "./Photo";
import { Price } from "./Price";

interface Listener {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: { 0: { transcript: string }; isFinal: boolean }[] }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
}
type Voice = { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };
const voice = () => (window as Voice).SpeechRecognition ?? (window as Voice).webkitSpeechRecognition;
const never = () => () => {};
const NONE: string[] = [];

export function SearchBox({ initial = "", to = "/search", big = false, used = false, hints = NONE }: { initial?: string; to?: string; big?: boolean; used?: boolean; hints?: string[] }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [list, setList] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useStored<string[]>("sadaf.recent", NONE);
  const canSpeak = useSyncExternalStore(never, () => !!voice(), () => false);
  const listener = useRef<Listener | null>(null);
  // An answer that arrives late must not wipe out the next search someone is already typing.
  const [from, setFrom] = useState(initial);
  if (from !== initial) {
    setFrom(initial);
    if (!open) setText(initial);
  }
  const [listening, setListening] = useState(false);
  const [busy, start] = useTransition();
  const [hint, setHint] = useState(0);
  const rolling = hints.length > 1 && !text && !open && !listening;

  // The hint goes through the list once and stops.
  useEffect(() => {
    if (!rolling || hint >= hints.length * 2 - 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = setTimeout(() => setHint(hint + 1), hint ? 2400 : 3200);
    return () => clearTimeout(wait);
  }, [rolling, hint, hints.length]);

  // "/" jumps to the search box, as on most search sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      listener.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!open || text.trim().length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(text)}`, { signal: stop.signal });
        if (res.ok) {
          setList(await res.json());
          setActive(-1);
        }
      } catch {
        // Suggestions are a bonus. Typing and searching work without them.
      }
    }, 110);
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [text, open]);

  const go = (q: string) => {
    const query = q.trim();
    if (!query) return input.current?.focus();
    setText(query);
    setOpen(false);
    setRecent([query, ...recent.filter((r) => r !== query)].slice(0, 6));
    input.current?.blur();
    start(() => router.push(`${to}?q=${encodeURIComponent(query)}`));
  };

  const speak = () => {
    if (listening) return listener.current?.stop();
    const Kind = voice();
    if (!Kind) return;
    const l = new Kind();
    listener.current = l;
    l.lang = lang === "ar" ? "ar-BH" : "en-US";
    l.interimResults = true;
    let heard = "";
    l.onresult = (e) => {
      heard = Array.from(e.results, (r) => r[0].transcript).join(" ");
      setText(heard);
    };
    l.onend = () => {
      setListening(false);
      if (heard) go(heard);
    };
    setListening(true);
    l.start();
  };

  /** On a phone the keyboard covers half the page, so the box goes to the top and leaves room for the list. */
  const makeRoom = (box: HTMLFormElement | null) => {
    if (!box || !matchMedia("(max-width: 899px)").matches || box.getBoundingClientRect().top < 90) return;
    box.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const past = open && !text.trim();
  const shown: Suggestion[] = !open ? [] : past ? recent.map((q) => ({ q, image: null, price: null })) : text.trim().length >= 2 ? list : [];

  return (
    // The same box flies from the front page to the top of the results.
    <ViewTransition name="search-box" share="fly" default="none">
    <form
      role="search"
      className={big ? "box big" : "box"}
      action={to}
      onSubmit={(e) => {
        e.preventDefault();
        go(active >= 0 ? shown[active].q : text);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id} className="sr">{t("searchLabel")}</label>
      <input
        ref={input}
        id={id}
        name="q"
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        dir={text ? "auto" : undefined}
        maxLength={120}
        value={text}
        placeholder={listening ? t("listening") : hints.length ? " " : t(used ? "usedPlaceholder" : "searchPlaceholder")}
        role="combobox"
        aria-expanded={shown.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        onFocus={(e) => {
          setOpen(true);
          makeRoom(e.currentTarget.form);
        }}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (!shown.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
          e.preventDefault();
          const n = shown.length + 1;
          setActive((a) => ((a + 1 + (e.key === "ArrowDown" ? 1 : n - 1)) % n) - 1);
        }}
      />
      {hints.length > 0 && !text && !listening && (
        <span className="hint" aria-hidden="true">
          {hint > 0 && <span key={hint - 1} className="gone">{hints[(hint - 1) % hints.length]}</span>}
          <span key={hint} className={hint ? "come" : undefined}>{hints[hint % hints.length]}</span>
        </span>
      )}
      {text ? (
        <button type="button" className="box-btn" aria-label={t("clear")} onClick={() => { setText(""); input.current?.focus(); }}><CloseIcon /></button>
      ) : (
        <>
          {canSpeak && <button type="button" className={listening ? "box-btn hearing" : "box-btn"} aria-pressed={listening} aria-label={t("voice")} title={t("voice")} onClick={speak}><MicIcon /></button>}
          <Link href="/scan" className="box-btn" aria-label={t("scanButton")} title={t("scanButton")}><ScanIcon /></Link>
        </>
      )}
      <button type="submit" className="btn go" data-busy={busy || undefined} aria-label={t("searchButton")}><SearchIcon /></button>
      <ul id={`${id}-list`} role="listbox" aria-label={past ? t("recent") : t("navSearch")} className="suggest" hidden={!shown.length}>
        {past && shown.length > 0 && <li role="presentation" className="suggest-head"><span>{t("recent")}</span><button type="button" className="text-btn" onClick={() => setRecent([])}>{t("clearRecent")}</button></li>}
        {shown.map((s, i) => (
          <li key={s.q} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => go(s.q)}>
            {past ? <SearchIcon /> : <Photo src={s.image} width={120} />}
            <bdi>{past ? s.q : <Ending of={pretty(s.q)} typed={text} />}</bdi>
            {s.price !== null && <Price value={s.price} />}
          </li>
        ))}
      </ul>
    </form>
    </ViewTransition>
  );
}

/** What was typed stays light and the rest stands out, so the eye goes to the difference. */
function Ending({ of, typed }: { of: string; typed: string }) {
  const start = typed.trimStart();
  // Arabic letters join, so a word is never cut in two.
  if (of.length === start.length || !of.toLowerCase().startsWith(start.toLowerCase()) || /^\p{Script=Arabic}/u.test(of.slice(start.length))) return of;
  return <><span>{of.slice(0, start.length)}</span>{of.slice(start.length)}</>;
}
