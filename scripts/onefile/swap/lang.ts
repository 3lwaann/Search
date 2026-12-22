import { translator, type Lang } from "@/lib/i18n";

let lang: Lang = "en";
try {
  if (localStorage.getItem("sadaf.lang") === "ar") lang = "ar";
} catch {
  // No storage here. English is used.
}

// The language button writes a cookie. A local file cannot have cookies, so the choice is caught and kept here.
Object.defineProperty(document, "cookie", {
  get: () => "",
  set: (v: string) => {
    lang = /lang=ar/.test(v) ? "ar" : "en";
    try {
      localStorage.setItem("sadaf.lang", lang);
    } catch {
      // Forgotten when the page closes.
    }
  },
});

export const getLang = async () => ({ lang, t: translator(lang) });
