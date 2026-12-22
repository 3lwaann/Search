import Link from "next/link";
import { Tile } from "@/components/HitRow";
import { SearchBox } from "@/components/SearchBox";
import { Strand } from "@/components/Strand";
import { formatBhd } from "@/lib/money";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";

export default async function Home() {
  const { t } = await getLang();
  const h = home();
  const to = (q: string) => `/search?q=${encodeURIComponent(q)}`;
  return (
    <>
      <section className="velvet hero">
        <div className="wrap">
          <div className="hero-lines"><h1>{t("heroTitle")}</h1></div>
          <p className="hero-text">{t("heroText", { s: h.readStores.toLocaleString("en-US") })}</p>
          <SearchBox big />
        </div>
        {h.string && (
          <>
            <Strand pearls={h.string.pearls} edge={0.05} ends={false} />
            <p className="wrap hero-note">
              <span><b><bdi>{h.string.q}</bdi></b>. {t("stringText", { n: h.string.n, price: formatBhd(h.string.pearls[0].price), store: h.string.pearls[0].shop })}</span>
              <Link href={to(h.string.q)}>{t("seePrices")}</Link>
            </p>
          </>
        )}
      </section>

      <div className="wrap body">
        {h.popular.length > 0 && (
          <section className="block">
            <div className="head"><h2>{t("tryThese")}</h2></div>
            <div className="tiles">{h.popular.map(({ q, hit }) => (<Tile key={q} hit={hit} heading={q} href={to(q)} />))}</div>
          </section>
        )}
        {h.cuts.length > 0 && (
          <section className="block">
            <div className="head"><h2>{t("cuts")}</h2><p>{t("cutsText")}</p></div>
            <div className="tiles">{h.cuts.map((x) => (<Tile key={x.id} hit={x} />))}</div>
          </section>
        )}
        {h.cars.length > 0 && (
          <section className="block">
            <div className="head"><h2>{t("usedCars")}</h2><p><Link href="/used">{t("seeAll")}</Link></p></div>
            <div className="tiles cars">{h.cars.slice(0, 4).map((x) => (<Tile key={x.id} hit={x} />))}</div>
          </section>
        )}
      </div>
    </>
  );
}
