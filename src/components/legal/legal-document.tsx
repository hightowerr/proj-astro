import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { slugifyHeading } from "@/lib/legal-slug";

/** Plain text of rendered children, for heading ids. */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

function heading(Tag: "h1" | "h2" | "h3" | "h4"): NonNullable<Components["h1"]> {
  function LegalHeading({ children }: { children?: ReactNode }) {
    return <Tag id={slugifyHeading(textOf(children))}>{children}</Tag>;
  }
  LegalHeading.displayName = `LegalHeading(${Tag})`;
  return LegalHeading;
}

const components: Components = {
  h1: heading("h1"),
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  table: ({ children }) => (
    <div className="legal-table-wrap">
      <table>{children}</table>
    </div>
  ),
};

/** Renders a published legal document (#175). Raw HTML in the Markdown is not rendered. */
export function LegalDocument({ markdown }: { markdown: string }) {
  return (
    <article className="legal-prose mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </article>
  );
}
