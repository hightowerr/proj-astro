import { readFileSync } from "node:fs";
import path from "node:path";
import { SUPPORT_EMAIL, SUPPORT_REPLY_TIME } from "@/lib/support";

/**
 * Legal pages (#175). Each file in `src/content/legal/` starts with a
 * `status: draft` or `status: published` line. A draft renders not-found, so
 * the files can merge before the owner's review (D1). A published file must
 * pass `assertPublishable`, so no placeholder, review note or draft banner can
 * reach a live page.
 */

export type LegalName = "terms" | "privacy";
export type LegalStatus = "draft" | "published";

/** `LEGAL_CONTENT_DIR` lets tests serve fixture files; production never sets it. */
export function legalDir(): string {
  return process.env.LEGAL_CONTENT_DIR ?? path.join(process.cwd(), "src", "content", "legal");
}

const TOKENS: Record<string, string> = {
  support_email: SUPPORT_EMAIL,
  support_reply_time: SUPPORT_REPLY_TIME,
};

export function parseLegalFile(raw: string): { status: LegalStatus; body: string } {
  const match = /^status:\s*(draft|published)\s*\r?\n/.exec(raw);
  if (!match) throw new Error("Legal file must start with 'status: draft' or 'status: published'");
  return { status: match[1] as LegalStatus, body: raw.slice(match[0].length) };
}

/** Replace `{{token}}` from the support constants; unknown tokens are left for the guard. */
export function fillTokens(body: string): string {
  return body.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (whole, key: string) => TOKENS[key] ?? whole);
}

/**
 * Throws when text still holds anything a reviewer must resolve (gate review I1, M1):
 * - any bracketed text that is not a Markdown link, including numbers and text
 *   split across a line break ("[90]", "[REGION — e.g. EU/US]");
 * - the words REVIEW or DRAFT;
 * - an unreplaced `{{token}}`.
 */
export function assertPublishable(text: string): void {
  const problems: string[] = [];
  const placeholder = /\[[^\]]+\](?!\()/g;
  for (const m of text.matchAll(placeholder)) problems.push(`placeholder ${m[0].replace(/\s+/g, " ")}`);
  for (const word of ["REVIEW", "DRAFT"]) if (text.includes(word)) problems.push(`the word ${word}`);
  for (const m of text.matchAll(/\{\{[^}]*\}\}/g)) problems.push(`unreplaced token ${m[0]}`);
  if (problems.length > 0) {
    throw new Error(`Legal text is not publishable: ${problems.join("; ")}`);
  }
}

/** The published, token-filled body; null while the file is a draft. */
export function loadLegalDocument(name: LegalName, dir: string = legalDir()): string | null {
  const { status, body } = parseLegalFile(readFileSync(path.join(dir, `${name}.md`), "utf8"));
  if (status !== "published") return null;
  const filled = fillTokens(body);
  assertPublishable(filled);
  return filled;
}

export function isLegalPublished(name: LegalName, dir: string = legalDir()): boolean {
  return parseLegalFile(readFileSync(path.join(dir, `${name}.md`), "utf8")).status === "published";
}

export { slugifyHeading } from "@/lib/legal-slug";
