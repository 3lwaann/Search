import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const { t } = await getLang();
  return (
    <>
      <section className="velvet"><div className="wrap"><div className="intro"><h1>{t("savedTitle")}</h1></div></div></section>
      <div className="wrap body"><SavedList /></div>
    </>
  );
}
