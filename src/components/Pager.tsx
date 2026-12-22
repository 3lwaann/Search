import Link from "next/link";
import type { T } from "@/lib/i18n";

/** Previous and next page. `to` gives the address of a page. */
export function Pager({ page, pages, to, t }: { page: number; pages: number; to: (n: number) => string; t: T }) {
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label={t("pages")}>
      {page > 1 ? <Link className="btn ghost" href={to(page - 1)}>{t("previous")}</Link> : <span />}
      <p>{t("pageOf", { n: page.toLocaleString("en-US"), all: pages.toLocaleString("en-US") })}</p>
      {page < pages ? <Link className="btn ghost" href={to(page + 1)}>{t("next")}</Link> : <span />}
    </nav>
  );
}

/** The asked page, kept between the first and the last one. */
export function pageOf(asked: string | string[] | undefined, count: number, perPage: number): { page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(count / perPage));
  return { pages, page: Math.min(pages, Math.max(1, Math.floor(Number(asked)) || 1)) };
}
