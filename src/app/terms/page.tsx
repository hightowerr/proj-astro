import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/legal-document";
import { loadLegalDocument } from "@/lib/legal-documents";
import type { Metadata } from "next";

// Read the Markdown at build, never at request time (gate review I2).
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Terms of Service — ShowUp",
  description: "The terms for businesses using ShowUp, including subscriptions, refunds and deposits.",
};

export default function Page() {
  const markdown = loadLegalDocument("terms");
  if (!markdown) notFound();
  return <LegalDocument markdown={markdown} />;
}
