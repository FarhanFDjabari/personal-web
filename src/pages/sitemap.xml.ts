import { locales, localePath, pagePaths } from "@/lib/i18n"
import { absoluteUrl, getAlternates } from "@/lib/seo"

export function GET() {
  const entries = locales.flatMap((locale) =>
    pagePaths.map((path) => {
      const alternates = getAlternates(path)
        .map(({ hreflang, href }) => `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`)
        .join("")
      return `<url><loc>${absoluteUrl(localePath(locale, path))}</loc>${alternates}</url>`
    }),
  )

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`,
    { headers: { "Content-Type": "application/xml" } },
  )
}
