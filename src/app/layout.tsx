import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LangProvider } from "@/components/Lang";
import { getLang } from "@/lib/server/lang";
import "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sadaf, Bahrain price search", template: "%s | Sadaf" },
  description: "Search Bahrain and international stores at once, new and used, and see the cheapest price first in dinars.",
  applicationName: "Sadaf",
  appleWebApp: { capable: true, title: "Sadaf", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <LangProvider lang={lang}>
          <a className="skip" href="#main">{t("skip")}</a>
          <Header />
          <main id="main"><ViewTransition default={{ default: "page", filter: "none" }}>{children}</ViewTransition></main>
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
