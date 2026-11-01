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

/**
 * Recursively redact every string leaf of an arbitrary value, in place for
 * arrays and objects. Sentry attaches unstructured data to breadcrumbs and
 * requests — a console breadcrumb keeps the logged `Error` (its `message` and
 * `stack`) under `data.arguments`, and a JSON request body is an object — so
 * scrubbing only the top-level string fields leaves personal data in those
 * nested copies (error-tracking R6). The event is JSON-serialisable, so there
 * are no cycles to guard against.
 */
export function deepRedact(value: unknown): unknown {
  if (typeof value === "string") return redact(value)
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) value[i] = deepRedact(value[i])
    return value
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>
    for (const key of Object.keys(obj)) obj[key] = deepRedact(obj[key])
    return obj
  }
  return value
}

/** The subset of a Sentry event the scrub reads. Leaf fields are `unknown` so a
 *  real `ErrorEvent` is assignable without importing the SDK type. */
export interface ScrubbableEvent {
  message?: unknown
  exception?: { values?: Array<{ value?: unknown } | null> | null }
  request?: { query_string?: unknown; data?: unknown }
  breadcrumbs?: Array<{ message?: unknown; data?: unknown } | null> | null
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
  if (event.request && event.request.data != null) {
    // A request body is a string on urlencoded/text posts and an object on
    // JSON posts; redact both shapes.
    event.request.data = deepRedact(event.request.data)
  }
  for (const crumb of event.breadcrumbs ?? []) {
    if (!crumb) continue
    if (typeof crumb.message === "string") crumb.message = redact(crumb.message)
    // A console breadcrumb carries the logged value (often an `Error`) here.
    if (crumb.data != null) crumb.data = deepRedact(crumb.data)
  }
  return event
}
