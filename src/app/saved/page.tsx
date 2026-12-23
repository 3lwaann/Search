import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const { t } = await getLang();
  return (
    <div className="wrap">
      <section className="hero small"><h1>{t("savedTitle")}</h1></section>
      <SavedList />
    </div>
  );
}
