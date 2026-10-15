import { describe, expect, it } from "vitest"
import { escapeHtml, htmlToText } from "@/lib/html"

describe("htmlToText", () => {
  it("keeps the href so a plain-text reader can still reach the link", () => {
    const text = htmlToText('<p><a href="https://showup.dev/m/abc">Manage your booking</a></p>')
    expect(text).toBe("Manage your booking: https://showup.dev/m/abc")
  })

  it("does not repeat the URL when the label is the URL", () => {
    const text = htmlToText('<p><a href="https://meet.google.com/xyz">https://meet.google.com/xyz</a></p>')
    expect(text).toBe("https://meet.google.com/xyz")
  })

  it("separates block elements with a blank line", () => {
    expect(htmlToText("<p>One</p><p>Two</p>")).toBe("One\n\nTwo")
  })

  it("turns <br> into a single newline", () => {
    expect(htmlToText("<p>One<br>Two</p>")).toBe("One\nTwo")
  })

  it("reverses the entities escapeHtml writes", () => {
    const raw = `Cut & Style "deluxe" <tonight>`
    expect(htmlToText(`<p>${escapeHtml(raw)}</p>`)).toBe(raw)
  })

  it("drops script and style content rather than printing it", () => {
    const text = htmlToText("<style>p{color:red}</style><p>Hi</p><script>alert(1)</script>")
    expect(text).toBe("Hi")
  })

  it("collapses runs of blank lines left by nested block tags", () => {
    expect(htmlToText("<div><p>One</p></div><div><p>Two</p></div>")).toBe("One\n\nTwo")
  })

  it("returns an empty string for markup with no text", () => {
    expect(htmlToText("<html><body><br></body></html>")).toBe("")
  })
})
