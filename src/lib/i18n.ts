export const locales = ["en", "id"] as const
export type Locale = (typeof locales)[number]

/** English lives at the root and Indonesian under /id. */
export function localePath(locale: Locale, path: string): string {
  if (locale === "en") {
    return path
  }

  return path === "/" ? "/id" : `/id${path}`
}
