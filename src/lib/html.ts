/** Escape HTML special characters to prevent XSS in rendered email templates. */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Reverse of the entities `escapeHtml` writes. */
function unescapeHtml(str: string): string {
  return str
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
}

/**
 * Derive a `text/plain` alternative from rendered email HTML.
 *
 * Only for bodies that come from a stored template (the merchant-editable
 * reminder), where no hand-written plain text exists. Senders that build their
 * own copy should write the text part directly — it reads better than anything
 * derived here.
 *
 * Anchors become "label: href" so the link survives; block tags become line
 * breaks; everything else is dropped.
 */
export function htmlToText(html: string): string {
  return unescapeHtml(
    html
      .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, "")
      .replace(
        /<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi,
        (_m, href: string, label: string) => {
          const text = label.replace(/<[^>]+>/g, "").trim()
          const url = unescapeHtml(href).trim()
          if (!url) return text
          return text && text !== url ? `${text}: ${url}` : url
        }
      )
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
