import { getRevalidateToken } from "@/lib/admin-auth"
import { SITE_URL } from "@/lib/constants"
import { locales, localePath, pagePaths } from "@/lib/i18n"

const CACHED_PAGES = locales.flatMap((locale) => pagePaths.map((path) => localePath(locale, path)))

/** Rebuilds the pages Vercel has cached. Only Vercel caches pages, so this does nothing elsewhere. */
export async function rebuildCachedPages(): Promise<void> {
  const token = getRevalidateToken()
  if (!process.env.VERCEL || !token) {
    return
  }

  // The address comes from the environment, never the request, so the token cannot be sent elsewhere.
  const origin = process.env.VERCEL_ENV === "production" ? SITE_URL : `https://${process.env.VERCEL_URL}`
  const responses = await Promise.all(
    CACHED_PAGES.map((path) => fetch(`${origin}${path}`, { headers: { "x-prerender-revalidate": token } })),
  )

  const failed = responses.filter((response) => !response.ok)
  if (failed.length > 0) {
    throw new Error(`Could not rebuild ${failed.map((response) => new URL(response.url).pathname).join(", ")}`)
  }
}
