import { after } from "next/server"

/**
 * Better Auth `advanced.backgroundTasks.handler`.
 *
 * Better Auth routes every email send (password reset, verification,
 * change-email, delete-account) through `runInBackgroundOrAwait`. Without a
 * handler it awaits the send, so `/request-password-reset` takes a Resend
 * round-trip longer when the account exists than when it does not — a
 * timing side channel for account enumeration. With a handler the send runs
 * after the response and both paths return at the same latency; sign-up no
 * longer waits on Resend either.
 *
 * `after()` keeps the Vercel function alive until the task settles. It throws
 * outside a request scope (a script calling `auth.api.*`), so we fall back to
 * letting the promise float — Better Auth attaches its own `.catch` that logs
 * before handing the promise to us, and our senders never reject anyway.
 */
export function runAfterResponse(task: Promise<unknown>): void {
  try {
    after(task)
  } catch {
    void task
  }
}
