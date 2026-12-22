import type { Metadata, Viewport } from "next";
import { after } from "next/server";
import "@fontsource-variable/readex-pro";
import { Header } from "@/components/Header";
import { LangProvider } from "@/components/Lang";
import { refreshCatalog } from "@/lib/server/catalog";
import { getLang } from "@/lib/server/lang";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sadaf, Bahrain price search", template: "%s | Sadaf" },
  description: "Search Bahrain and international stores at once, new and used, and see the cheapest price first in dinars.",
  applicationName: "Sadaf",
  appleWebApp: { capable: true, title: "Sadaf", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#3a0f2c", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getLang();
  after(refreshCatalog);
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <LangProvider lang={lang}>
          <a className="skip" href="#main">{t("skip")}</a>
          <Header />
          <main id="main">{children}</main>
          <footer className="foot"><div className="wrap"><p>{t("footer")}</p></div></footer>
        </LangProvider>
      </body>
    </html>
  );
}
