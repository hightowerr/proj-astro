"use client"

/**
 * Root error boundary (#145). It replaces the whole document when the root
 * layout itself throws, so the app CSS may not be present — the styling is
 * inline, using Atelier Light palette values rather than CSS classes or theme
 * tokens. It reports the error to Sentry, then offers a reload.
 */
import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f9f9f7",
          color: "#1a1c1b",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <main style={{ maxWidth: "28rem", padding: "2rem", textAlign: "center" }}>
          <h1
            style={{
              margin: "0 0 0.75rem",
              fontSize: "1.5rem",
              fontWeight: 800,
              color: "#001e40",
            }}
          >
            Something went wrong
          </h1>
          <p style={{ margin: "0 0 1.5rem", color: "#43474f", lineHeight: 1.55 }}>
            An unexpected error occurred. Please try again, or contact support if
            the problem persists.
          </p>
          {error.digest && (
            <p style={{ margin: "0 0 1rem", fontSize: "0.75rem", color: "#737780" }}>
              Error ID: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            style={{
              appearance: "none",
              border: "none",
              borderRadius: "0.5rem",
              padding: "0.625rem 1.25rem",
              background: "#001e40",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
