import type { Metadata } from "next";
import { Scanner } from "@/components/Scanner";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Scan" };

export default async function ScanPage() {
  const { t } = await getLang();
  return (
    <>
      <section className="velvet"><div className="wrap"><div className="intro"><h1>{t("scanTitle")}</h1><p>{t("scanText")}</p></div></div></section>
      <div className="wrap body"><Scanner /></div>
    </>
  );
}
