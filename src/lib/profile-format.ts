import type { Locale } from "@/lib/i18n"
import type { ProfileExperience } from "@/lib/model/profile"
import { translations } from "@/lib/translations"

const DATE_LOCALES: Record<Locale, string> = { en: "en-US", id: "id-ID" }

export type SummaryBlock = { type: "paragraph"; text: string } | { type: "list"; items: string[] }

export function parseSummaryBlocks(summary: string): SummaryBlock[] {
  const lines = summary
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return []
  }

  const blocks: SummaryBlock[] = []
  let pendingParagraph: string[] = []
  let pendingList: string[] = []

  const flushParagraph = () => {
    if (pendingParagraph.length > 0) {
      blocks.push({ type: "paragraph", text: pendingParagraph.join(" ") })
      pendingParagraph = []
    }
  }

  const flushList = () => {
    if (pendingList.length > 0) {
      blocks.push({ type: "list", items: pendingList })
      pendingList = []
    }
  }

  for (const line of lines) {
    const bullet = line.match(/^[-*•▪◦‣]\s+(.+)$/) || line.match(/^\d+[.)]\s+(.+)$/)
    if (bullet) {
      flushParagraph()
      pendingList.push(...splitInlineBulletItems(bullet[1].trim()))
    } else {
      flushList()
      pendingParagraph.push(line)
    }
  }

  flushParagraph()
  flushList()

  if (blocks.length === 1 && blocks[0].type === "paragraph") {
    return splitInlineBullets(blocks[0].text)
  }

  return blocks
}

function splitInlineBullets(text: string): SummaryBlock[] {
  const startsWithBullet = /^[•▪◦‣]\s+/.test(text.trim())
  const items = splitInlineBulletItems(text)

  if (items.length <= 1) {
    return [{ type: "paragraph", text }]
  }

  const [intro, ...bullets] = items
  if (!startsWithBullet && bullets.length > 0) {
    return [
      { type: "paragraph", text: intro },
      { type: "list", items: bullets },
    ]
  }

  return [
    ...(intro.endsWith(":") ? [{ type: "paragraph" as const, text: intro }] : []),
    { type: "list", items: intro.endsWith(":") ? bullets : items },
  ]
}

function splitInlineBulletItems(text: string): string[] {
  return text
    .split(/(?:^|\s+)[•▪◦‣]\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function getHeadlineRole(headline: string): string {
  return headline.split("|")[0].trim()
}

export function formatPeriod(locale: Locale, startDate?: string, endDate?: string | null): string {
  if (!startDate && !endDate) {
    return ""
  }

  const start = startDate ? formatMonth(locale, startDate) : "?"
  const end = endDate ? formatMonth(locale, endDate) : translations[locale]["experience.present"]
  return `${start} – ${end}`
}

export function formatMonth(locale: Locale, value: string): string {
  const time = parseDateTime(value)
  if (!time || /^\d{4}$/.test(value.trim())) {
    return value.trim()
  }

  return new Intl.DateTimeFormat(DATE_LOCALES[locale], { month: "short", year: "numeric" }).format(time)
}

export function formatDay(locale: Locale, isoDate: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], { dateStyle: "medium", timeZone: "UTC" }).format(new Date(isoDate))
}

export function sortExperience(experience: ProfileExperience[]): ProfileExperience[] {
  return [...experience].sort((a, b) => getExperienceSortTime(b) - getExperienceSortTime(a))
}

export function getCurrentCompany(experience: ProfileExperience[]): string | undefined {
  return sortExperience(experience).find((item) => !item.endDate)?.company
}

function getExperienceSortTime(item: { startDate?: string; endDate?: string | null }): number {
  if (!item.endDate) {
    return Number.MAX_SAFE_INTEGER
  }

  return parseDateTime(item.endDate) || parseDateTime(item.startDate) || 0
}

function parseDateTime(value?: string | null): number {
  if (!value) {
    return 0
  }

  const normalized = value.trim()
  const yearMonth = normalized.match(/^(\d{4})-(\d{1,2})$/)
  if (yearMonth) {
    return new Date(Number(yearMonth[1]), Number(yearMonth[2]) - 1, 1).getTime()
  }

  const yearOnly = normalized.match(/^\d{4}$/)
  if (yearOnly) {
    return new Date(Number(normalized), 0, 1).getTime()
  }

  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? 0 : date.getTime()
}
