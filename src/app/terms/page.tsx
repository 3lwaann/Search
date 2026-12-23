import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Terms" };

export default async function TermsPage() {
  return PolicyPage({ policy: "terms" });
}
