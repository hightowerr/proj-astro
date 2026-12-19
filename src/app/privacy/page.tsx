import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/legal-document";
import { loadLegalDocument } from "@/lib/legal-documents";
import type { Metadata } from "next";

// Read the Markdown at build, never at request time (gate review I2).
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Privacy Policy — ShowUp",
  description: "How ShowUp handles personal information for businesses, their customers and visitors.",
};

export default function Page() {
  const markdown = loadLegalDocument("privacy");
  if (!markdown) notFound();
  return <LegalDocument markdown={markdown} />;
}
