import { FULL_NAME, GITHUB_USERNAME, LINKS, SITE_URL } from "@/lib/constants"
import { localePath, locales, type Locale, type PagePath } from "@/lib/i18n"
import type { PersonalProfile } from "@/lib/model/profile"
import { sortExperience } from "@/lib/profile-format"

const PERSON_ID = `${SITE_URL}/#person`

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href

/** Every language version of a page, plus the default for visitors in any other language. */
export function getAlternates(path: PagePath) {
  return [
    ...locales.map((locale) => ({ hreflang: locale as string, href: absoluteUrl(localePath(locale, path)) })),
    { hreflang: "x-default", href: absoluteUrl(path) },
  ]
}

/** Tells search engines who the site is about, using the imported profile. */
export function getHomeStructuredData(locale: Locale, profile: PersonalProfile, role: string) {
  const employer = sortExperience(profile.experience).find((item) => !item.endDate)?.company

  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: FULL_NAME, alternateName: GITHUB_USERNAME, url: absoluteUrl("/") },
      {
        "@type": "ProfilePage",
        url: absoluteUrl(localePath(locale, "/")),
        inLanguage: locale,
        dateModified: profile.updatedAt,
        mainEntity: {
          "@type": "Person",
          "@id": PERSON_ID,
          name: FULL_NAME,
          alternateName: GITHUB_USERNAME,
          jobTitle: role,
          description: profile.about,
          url: absoluteUrl("/"),
          sameAs: [LINKS.github, LINKS.linkedin, LINKS.medium],
          worksFor: employer ? { "@type": "Organization", name: employer } : undefined,
          alumniOf: profile.education.map((item) => ({ "@type": "EducationalOrganization", name: item.school })),
          knowsAbout: profile.skills,
        },
      },
    ],
  }
}

/** Escapes "<" so profile text can never close the script tag it is written into. */
export const toJsonLd = (data: object) => JSON.stringify(data).replaceAll("<", "\\u003c")
