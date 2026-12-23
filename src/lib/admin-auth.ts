import { createHash, createHmac, timingSafeEqual } from "node:crypto"

const digest = (value: string) => createHash("sha256").update(value).digest()

/** Compares hashes so the check takes the same time for any input. */
export function isAdminPassword(password: unknown, expected: string): boolean {
  return typeof password === "string" && timingSafeEqual(digest(password), digest(expected))
}

/** Lets the admin endpoints ask Vercel to rebuild a cached page, without a second secret to configure. */
export function getRevalidateToken(): string | undefined {
  const password = process.env.LINKEDIN_IMPORT_PASSWORD
  return password ? createHmac("sha256", password).update("vercel-isr-revalidate").digest("hex") : undefined
}
