import Link from "next/link";
import { LEGAL, OWNER, UPDATED, type Policy } from "@/lib/legal";
import { monthName } from "@/lib/posted";
import { getLang } from "@/lib/server/lang";
import { Kept } from "./Kept";
import { Segment } from "./Segment";

const ALL: Policy[] = ["privacy", "cookies", "terms"];

/** Privacy, cookies or terms: what matters in three lines, then the whole text. */
export async function PolicyPage({ policy }: { policy: Policy }) {
  const { lang, t } = await getLang();
  const doc = LEGAL[lang][policy];
  const parts = (OWNER.name || OWNER.email) && policy !== "cookies" ? [...doc.parts, { id: "contact", title: t("writeUs"), text: [] }] : doc.parts;
  return (
    <div className="wrap policy">
      <header>
        <Segment at={ALL.indexOf(policy)} label={t("policies")}>
          {ALL.map((p) => (<Link key={p} href={`/${p}`} aria-current={p === policy ? "page" : undefined}>{t(p)}</Link>))}
        </Segment>
        <h1>{doc.title}</h1>
        <ul className="policy-short">{doc.short.map((s) => (<li key={s}>{s}</li>))}</ul>
      </header>
      {policy === "cookies" && <Kept />}
      <div className="policy-body">
        <nav aria-label={doc.title}>
          <ul>{parts.map((p) => (<li key={p.id}><a href={`#${p.id}`}>{p.title}</a></li>))}</ul>
          <p>{t("updated", { when: `${Number(UPDATED.slice(8))} ${monthName(UPDATED, lang)}` })}</p>
        </nav>
        <article>
          {parts.map((p) => (
            <section key={p.id} id={p.id}>
              <h2>{p.title}</h2>
              {p.id === "contact" ? (
                <>
                  {[OWNER.name, OWNER.address].filter(Boolean).map((x) => (<p key={x}>{x}</p>))}
                  {OWNER.email && <p><a href={`mailto:${OWNER.email}`} dir="ltr">{OWNER.email}</a></p>}
                </>
              ) : p.text.map((x) => (<p key={x}>{x}</p>))}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
