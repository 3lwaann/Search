import Link from "next/link";
import { Tile } from "@/components/HitRow";
import { ListIcon, ScanIcon, UsedIcon } from "@/components/Icons";
import { SearchBox } from "@/components/SearchBox";
import { Shell } from "@/components/Shell";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";

export default async function Home() {
  const { t } = await getLang();
  const h = home();
  const thousands = Math.floor(h.products / 1000) * 1000;
  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-text">
            <h1>{t("heroTitle", { n: thousands.toLocaleString("en-US") })}</h1>
            <p>{t("heroText", { s: h.readStores })}</p>
          </div>
          <SearchBox big />
        </div>
        <div className="shell-box"><Shell className="shell" /></div>
      </section>

      {h.popular.length > 0 && (
        <section className="wrap block">
          <div className="head"><h2>{t("tryThese")}</h2><p>{t("tryText")}</p></div>
          <div className="tiles">
            {h.popular.map(({ q, hit }) => (<Tile key={q} hit={hit} heading={q} href={`/search?q=${encodeURIComponent(q)}`} />))}
          </div>
        </section>
      )}

      <section className="ways">
        <div className="wrap">
          <h2>{t("ways")}</h2>
          <ul>
            <li><Link href="/scan"><ScanIcon /><b>{t("wayScan")}</b><span>{t("wayScanText")}</span></Link></li>
            <li><Link href="/list"><ListIcon /><b>{t("wayList")}</b><span>{t("wayListText")}</span></Link></li>
            <li><Link href="/used"><UsedIcon /><b>{t("wayUsed")}</b><span>{t("wayUsedText")}</span></Link></li>
          </ul>
        </div>
      </section>

      {h.cuts.length > 0 && (
        <section className="wrap block">
          <div className="head"><h2>{t("cuts")}</h2><p>{t("cutsText")}</p></div>
          <div className="tiles">{h.cuts.map((x) => (<Tile key={x.id} hit={x} />))}</div>
        </section>
      )}

      {h.cars.length > 0 && (
        <section className="wrap block">
          <div className="head"><h2>{t("usedCars")}</h2><p><Link href="/used">{t("seeAll")}</Link></p></div>
          <div className="tiles cars">{h.cars.slice(0, 8).map((x) => (<Tile key={x.id} hit={x} />))}</div>
        </section>
      )}
    </>
  );
}
