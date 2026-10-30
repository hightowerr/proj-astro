/**
 * Redact customer personal data from a Sentry event before it leaves the
 * system (UC error-tracking R6). The scrub mutates the event in place and is
 * wired as `beforeSend` in every `Sentry.init`. It is a pure function with no
 * SDK import, so a unit test can drive it directly.
 *
 * The scrub errs toward over-redaction: a value that merely looks like a phone
 * number is redacted. Losing a stray digit run is safe; leaking a real number
 * is not.
 */

const EMAIL = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
// A run of digits with phone punctuation, redacted only when it holds 7+ digits
// so short numbers (line numbers, ports, small ids) survive.
const PHONE = /\+?\d[\d\s().-]{5,}\d/g

export function redact(text: string): string {
  return text
    .replace(EMAIL, "[email]")
    .replace(PHONE, (match) =>
      match.replace(/\D/g, "").length >= 7 ? "[phone]" : match,
    )
}

/** The subset of a Sentry event the scrub reads. Leaf fields are `unknown` so a
 *  real `ErrorEvent` is assignable without importing the SDK type. */
export interface ScrubbableEvent {
  message?: unknown
  exception?: { values?: Array<{ value?: unknown } | null> | null }
  request?: { query_string?: unknown; data?: unknown }
  breadcrumbs?: Array<{ message?: unknown } | null> | null
}

/** Redact phone and email in place across the event's text-bearing fields. */
export function scrubEvent(event: ScrubbableEvent): ScrubbableEvent {
  if (typeof event.message === "string") {
    event.message = redact(event.message)
  }
  for (const ex of event.exception?.values ?? []) {
    if (ex && typeof ex.value === "string") ex.value = redact(ex.value)
  }
  if (event.request && typeof event.request.query_string === "string") {
    event.request.query_string = redact(event.request.query_string)
  }
  if (event.request && typeof event.request.data === "string") {
    event.request.data = redact(event.request.data)
  }
  for (const crumb of event.breadcrumbs ?? []) {
    if (crumb && typeof crumb.message === "string") {
      crumb.message = redact(crumb.message)
    }
  }
  return event
}
