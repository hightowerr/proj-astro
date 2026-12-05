/** One heading-id rule for the legal renderer and every link into a legal page (#175, gate review I4). */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** The privacy policy's "11. Your rights" section. */
export const PRIVACY_RIGHTS_HREF = `/privacy#${slugifyHeading("11. Your rights")}`;
