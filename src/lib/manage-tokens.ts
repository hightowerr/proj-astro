import { createHash, createHmac, randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { isProductionRuntime } from "@/lib/env";
import { appointments, bookingManageTokens } from "@/lib/schema";

/**
 * Generate a secure random token (32 bytes = 64 hex characters)
 */
export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Hash a token using SHA256
 * We use SHA256 (not bcrypt) because:
 * 1. Tokens are 32+ bytes of random data (not user passwords)
 * 2. Fast hashing is acceptable for high-entropy random tokens
 * 3. SHA256 is sufficient for preventing token leakage in DB dumps
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * The HMAC key behind every derived manage token.
 *
 * Production requires `MANAGE_TOKEN_SECRET`, which `checkEnv` enforces at boot.
 * Outside production the key falls back to `BETTER_AUTH_SECRET`, so a local
 * checkout and the test suite need no extra setup. Each environment keys its
 * own database, so the two never have to agree.
 *
 * `isProductionRuntime` decides, not `NODE_ENV`: Vercel Preview also runs with
 * NODE_ENV=production, so the raw check refused the fallback there and no
 * manage link could be built at all (#164 VERIFY F5). Preview still sets its
 * own `MANAGE_TOKEN_SECRET`, so the fallback stays a local-checkout path.
 */
function getManageTokenSecret(): string {
  const secret = process.env.MANAGE_TOKEN_SECRET;
  if (secret) {
    return secret;
  }

  if (isProductionRuntime()) {
    throw new Error("MANAGE_TOKEN_SECRET is required in production");
  }

  const fallback = process.env.BETTER_AUTH_SECRET;
  if (fallback) {
    return fallback;
  }

  throw new Error("MANAGE_TOKEN_SECRET is not set");
}

/**
 * Derive the manage token for an appointment (UC-9 BR-2, BR-6).
 *
 * The token is an HMAC of the appointment id, so every sender produces the same
 * link at any later time. Three of the four message surfaces run where no raw
 * token has ever existed: the Stripe webhook that confirms a paid booking, and
 * both reminder crons (#164).
 */
export function deriveManageToken(appointmentId: string): string {
  return createHmac("sha256", getManageTokenSecret())
    .update(appointmentId)
    .digest("hex");
}

/**
 * Strip the raw manage token out of a message body before the body is stored.
 *
 * A manage link is a bearer credential: whoever holds the URL can cancel that
 * booking. Every sender files its rendered body in `message_log`, which the
 * merchant reads and a database copy carries, so the stored body must not hold
 * a working link (UC-9: the database holds no raw manage token).
 *
 * The customer still receives the real link. Only the stored copy is redacted,
 * and `bodyHash` keeps hashing the body that was actually sent, so the audit
 * fingerprint still describes the real message.
 *
 * The pattern matches a derived token and a legacy random token alike, because
 * both are 64 hex characters.
 */
const MANAGE_TOKEN_IN_URL = /\/manage\/[0-9a-f]{64}/g;

export function redactManageTokens(body: string): string {
  return body.replace(MANAGE_TOKEN_IN_URL, "/manage/[redacted]");
}

/**
 * Issue the manage token for an appointment and return it (UC-9 BR-3, BR-4).
 *
 * Stores the hash alone, and sets the expiry to the appointment's end, so the
 * link dies with the booking it manages. The upsert is idempotent, and it
 * replaces a random token row issued before #164.
 *
 * Throws when the appointment is missing, or when the write fails, so a sender
 * never delivers a link the System cannot validate (BR-9).
 */
export async function ensureManageToken(
  appointmentId: string
): Promise<string> {
  const rawToken = deriveManageToken(appointmentId);
  const tokenHash = hashToken(rawToken);

  const [appointment] = await db
    .select({ endsAt: appointments.endsAt })
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .limit(1);

  if (!appointment) {
    throw new Error(`Appointment not found for manage token: ${appointmentId}`);
  }

  await db
    .insert(bookingManageTokens)
    .values({
      appointmentId,
      tokenHash,
      expiresAt: appointment.endsAt,
    })
    .onConflictDoUpdate({
      target: bookingManageTokens.appointmentId,
      set: { tokenHash, expiresAt: appointment.endsAt },
    });

  return rawToken;
}

/**
 * Create a random manage token for an appointment.
 *
 * Legacy. New callers use `ensureManageToken`, because a random token cannot be
 * reproduced by a later sender (invariant 40). Kept for the tests that assert
 * the pre-#164 row shape.
 */
export async function createManageToken(
  appointmentId: string,
  expiryDays: number = 90
): Promise<string> {
  const rawToken = generateToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiryDays);

  await db.insert(bookingManageTokens).values({
    appointmentId,
    tokenHash,
    expiresAt,
  });

  return rawToken;
}

/**
 * Validate a manage token and return the appointment ID
 * Returns null if token is invalid or expired
 */
export async function validateToken(
  rawToken: string
): Promise<string | null> {
  const tokenHash = hashToken(rawToken);

  const [tokenRecord] = await db
    .select()
    .from(bookingManageTokens)
    .where(eq(bookingManageTokens.tokenHash, tokenHash))
    .limit(1);

  if (!tokenRecord) {
    return null;
  }

  if (tokenRecord.expiresAt && tokenRecord.expiresAt < new Date()) {
    return null;
  }

  return tokenRecord.appointmentId;
}
