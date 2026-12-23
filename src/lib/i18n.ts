export const locales = ["en", "id"] as const
export type Locale = (typeof locales)[number]

/** Pages that exist in every language, by their English path. */
export const pagePaths = ["/", "/blog"] as const
export type PagePath = (typeof pagePaths)[number]

/** English lives at the root and Indonesian under /id. */
export function localePath(locale: Locale, path: string): string {
  if (locale === "en") {
    return path
  }

  return path === "/" ? "/id" : `/id${path}`
}
