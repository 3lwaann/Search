import Link from "next/link";
import { ViewTransition } from "react";
import { Card } from "@/components/Card";
import { Lean } from "@/components/Lean";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/Price";
import { SearchBox } from "@/components/SearchBox";
import { Shelf } from "@/components/Shelf";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";
import { itemName } from "@/lib/text";

export default async function Home() {
  const { lang, t } = await getLang();
  const h = home();
  const to = (q: string) => `/search?q=${encodeURIComponent(q)}`;
  return (
    <div className="wrap">
      <section className="hero">
        <h1>{t("heroTitle")}</h1>
        <SearchBox big hints={["iPhone 17 Pro Max", ...h.kinds.slice(0, 7).map((k) => (lang === "ar" ? k.ar : k.en))]} />
      </section>

      <nav className="kinds" aria-label={t("kinds")}>
        {h.kinds.map((k) => (
          <Link key={k.q} href={to(k.q)} prefetch={false}>
            <Photo src={k.src} box={k.box} width={360} eager />
            <span>{lang === "ar" ? k.ar : k.en}</span>
          </Link>
        ))}
      </nav>

      <Lean className="bento" label={t("tryThese")}>
        {h.models.map((m, i) => (
          <Link key={m.q} href={to(m.q)} className="big-tile" prefetch={false}>
            <span className="big-name"><bdi>{m.name}</bdi></span>
            {m.price !== null && <span className="big-price">{t("from")} <Price value={m.price} /></span>}
            <ViewTransition name={itemName(m.q)} share="fly" default="none"><Photo src={m.src} box={m.box} width={i === 0 ? 1000 : 700} eager={i < 4} /></ViewTransition>
          </Link>
        ))}
      </Lean>

      {h.cuts.length > 0 && (<Shelf label={t("cuts")}>{h.cuts.map((x) => (<Card key={x.id} hit={x} />))}</Shelf>)}
      {h.cars.length > 0 && (<Shelf className="cars" label={t("usedCars")}>{h.cars.slice(0, 10).map((x) => (<Card key={x.id} hit={x} />))}</Shelf>)}
    </div>
  );
}
