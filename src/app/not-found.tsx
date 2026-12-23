import Link from "next/link";
import { getLang } from "@/lib/server/lang";

export default async function NotFound() {
  const { t } = await getLang();
  return (
    <div className="wrap none">
      <h1>{t("noPage")}</h1>
      <Link className="btn" href="/">{t("navSearch")}</Link>
    </div>
  );
}
