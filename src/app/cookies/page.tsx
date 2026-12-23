import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Cookies" };

export default async function CookiesPage() {
  return PolicyPage({ policy: "cookies" });
}
