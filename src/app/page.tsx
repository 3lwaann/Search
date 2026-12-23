import Link from "next/link";
import { Card } from "@/components/Card";
import { ScanIcon } from "@/components/Icons";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/Price";
import { SearchBox } from "@/components/SearchBox";
import { Shelf } from "@/components/Shelf";
import { Stage } from "@/components/Stage";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";

export default async function Home() {
  const { lang, t } = await getLang();
  const h = home();
  const name = (k: { en: string; ar: string }) => (lang === "ar" ? k.ar : k.en);
  return (
    <>
      <Stage models={h.models}>
        <h1>{t("heroTitle")}</h1>
        <SearchBox big hints={[h.models[0].name, ...h.kinds.slice(0, 7).map(name)]} />
        <p>{t("countLine", { n: h.priced.toLocaleString("en"), s: h.readStores.toLocaleString("en") })}</p>
      </Stage>

      <div className="wrap">
        <nav className="kinds" aria-label={t("kinds")}>
          {h.kinds.map((k) => (
            <Link key={k.q} href={`/search?q=${encodeURIComponent(k.q)}`} prefetch={false}>
              <span>{name(k)}</span>
              <Photo src={k.src} box={k.box} width={360} />
            </Link>
          ))}
        </nav>
        {h.cuts.length > 0 && (<Shelf label={t("cuts")}>{h.cuts.map((x) => (<Card key={x.id} hit={x} cut />))}</Shelf>)}
      </div>

      <Link href="/scan" className="point">
        <span className="wrap">
          <span className="point-say">
            <span className="point-line">{t("pointCamera")}</span>
            <span className="btn"><ScanIcon />{t("navScan")}</span>
          </span>
          <span className="lens" aria-hidden="true">
            <Photo src={h.scan.src} box={h.scan.box} width={700} />
            <span className="lens-corners"><i /><i /><i /><i /></span>
            <span className="lens-beam" />
            <span className="lens-found"><bdi>{name(h.scan)}</bdi>{h.scan.price !== null && <span>{t("from")} <Price value={h.scan.price} /></span>}</span>
          </span>
        </span>
      </Link>

      {h.cars.length > 0 && (<div className="wrap"><Shelf className="cars" label={t("usedCars")}>{h.cars.slice(0, 10).map((x) => (<Card key={x.id} hit={x} />))}</Shelf></div>)}
    </>
  );
}
