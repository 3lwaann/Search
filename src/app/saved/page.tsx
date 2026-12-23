import type { Metadata } from "next";
import { Card } from "@/components/Card";
import { SavedList } from "@/components/SavedList";
import { Shelf } from "@/components/Shelf";
import { home } from "@/lib/server/home";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const { t } = await getLang();
  return (
    <div className="wrap">
      <section className="hero small"><h1>{t("savedTitle")}</h1></section>
      <SavedList ideas={<Shelf className="ideas" label={t("cuts")}>{home().cuts.map((x) => (<Card key={x.id} hit={x} />))}</Shelf>} />
    </div>
  );
}
