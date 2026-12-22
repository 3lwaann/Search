import "server-only";
import { cookies } from "next/headers";
import { translator, type Lang } from "../i18n";

export async function getLang() {
  const lang: Lang = (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
  return { lang, t: translator(lang) };
}
