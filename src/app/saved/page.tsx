import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { getLang } from "@/lib/server/lang";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const { t } = await getLang();
  return (<div className="wrap page"><div className="intro"><h1>{t("savedTitle")}</h1></div><SavedList /></div>);
}
