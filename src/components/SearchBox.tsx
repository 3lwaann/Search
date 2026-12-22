"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, ScanIcon, SearchIcon } from "./Icons";
import { useLang } from "./Lang";

export function SearchBox({ initial = "", to = "/search", big = false, used = false }: { initial?: string; to?: string; big?: boolean; used?: boolean }) {
  const { t } = useLang();
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [list, setList] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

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
    input.current?.blur();
    router.push(`${to}?q=${encodeURIComponent(query)}`);
  };

  const shown = open && text.trim().length >= 2 ? list : [];

  return (
    <form
      role="search"
      className={big ? "box big" : "box"}
      action={to}
      onSubmit={(e) => {
        e.preventDefault();
        go(active >= 0 ? shown[active] : text);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id} className="sr">{t("searchLabel")}</label>
      <span className="box-icon"><SearchIcon /></span>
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
        dir="auto"
        maxLength={120}
        value={text}
        placeholder={t(used ? "usedPlaceholder" : "searchPlaceholder")}
        role="combobox"
        aria-expanded={shown.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        onFocus={() => setOpen(true)}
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
      {text ? (
        <button type="button" className="box-btn" aria-label={t("clear")} onClick={() => { setText(""); input.current?.focus(); }}><CloseIcon /></button>
      ) : (
        <Link href="/scan" className="box-btn" aria-label={t("scanButton")}><ScanIcon /></Link>
      )}
      <button type="submit" className="btn go">{t("searchButton")}</button>
      <ul id={`${id}-list`} role="listbox" className="suggest" hidden={!shown.length}>
        {shown.map((s, i) => (
          <li key={s} id={`${id}-${i}`} role="option" aria-selected={i === active} dir="auto" onMouseDown={(e) => e.preventDefault()} onClick={() => go(s)}>{s}</li>
        ))}
      </ul>
    </form>
  );
}
