/**
 * Runs once per server start. Fails the cold start when a required
 * environment variable is missing, so a bad Vercel env surfaces at deploy
 * rather than on the first request that needs the key (#97, #109).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { checkEnv } = await import("@/lib/env")
  checkEnv()
}
