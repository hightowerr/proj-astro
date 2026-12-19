import { isLegalPublished } from "@/lib/legal-documents";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const now = new Date();

  const pages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  // A legal page is listed only once published, so search engines never index a 404 (gate review S1).
  for (const name of ["terms", "privacy"] as const) {
    if (isLegalPublished(name)) {
      pages.push({ url: `${baseUrl}/${name}`, lastModified: now, changeFrequency: "yearly", priority: 0.3 });
    }
  }

  return pages;
}
