import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  return PolicyPage({ policy: "privacy" });
}
