import type { PinnedRepo } from "@/lib/services/github-repositories"

export interface LanguageShare {
  /** null groups every language too small to list. */
  name: string | null
  percent: number
}

export interface ProjectApp {
  id: string
  title: string
  description: string
  topics: string[]
  stars: number
  githubUrl: string
  liveUrl: string | null
  color: string
  iconPath: string | null
  initials: string
  languages: LanguageShare[]
}

const MIN_LANGUAGE_PERCENT = 5
const MAX_TOPICS = 3

// Every color keeps white text at or above 4.5:1 contrast.
const APP_COLORS = ["#c9343a", "#0b7a63", "#6a3bd6", "#a85600", "#0a66cf", "#3b4263", "#b02a78", "#00707f"]

const APP_ICONS: Array<{ keywords: RegExp; path: string }> = [
  { keywords: /bluetooth/, path: "M7 7.5l10 9-5 4.5V3l5 4.5-10 9" },
  { keywords: /remote|\btv\b/, path: "M8 3h8v18H8zM12 7v.01M11 11h2M11 14h2" },
  {
    keywords: /camera|photo/,
    path: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM8.5 13.2a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0",
  },
  {
    keywords: /security|privacy/,
    path: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  },
  { keywords: /to-?do\b|organi[sz]e/, path: "M4 12.5l5 5L20 6.5" },
  { keywords: /\bcli\b|terminal/, path: "M4 5h16v14H4zM8 10l2.5 2.5L8 15M13 15h3" },
  { keywords: /message|chat/, path: "M4 5h16v11h-9l-4 4v-4H4zM8 10.5h8" },
  {
    keywords: /website|landing/,
    path: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18",
  },
  {
    keywords: /document|markdown|notes?\b|catalog|pokedex/,
    path: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h6",
  },
]

export function toProjectApps(repos: PinnedRepo[]): ProjectApp[] {
  const colors = assignColors(repos.map((repo) => repo.title))

  return repos.map((repo, index) => ({
    id: repo.githubUrl,
    title: repo.title,
    description: repo.description,
    topics: repo.topics.slice(0, MAX_TOPICS),
    stars: repo.stars,
    githubUrl: repo.githubUrl,
    liveUrl: repo.liveUrl,
    color: colors[index],
    iconPath: findIcon(repo),
    initials: getInitials(repo.title),
    languages: getLanguageShares(repo.languages),
  }))
}

export function getLanguageShares(languages: Record<string, number>): LanguageShare[] {
  const entries = Object.entries(languages)
  const total = entries.reduce((sum, [, size]) => sum + size, 0)
  const listed = entries
    .map(([name, size]) => ({ name, percent: Math.round((size / total) * 100) }))
    .filter((share) => share.percent >= MIN_LANGUAGE_PERCENT)

  const other = 100 - listed.reduce((sum, share) => sum + share.percent, 0)
  const hasUnlisted = listed.length < entries.length
  return hasUnlisted && other > 0 ? [...listed, { name: null, percent: other }] : listed
}

/** Derives a stable color from each name, moving to the next free one on a clash. */
function assignColors(names: string[]): string[] {
  return names.reduce<string[]>((assigned, name) => {
    const start = [...name].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)
    const candidates = APP_COLORS.map((_, offset) => APP_COLORS[(start + offset) % APP_COLORS.length])
    return [...assigned, candidates.find((color) => !assigned.includes(color)) ?? candidates[0]]
  }, [])
}

function findIcon(repo: PinnedRepo): string | null {
  const text = [repo.title, repo.description, ...repo.topics].join(" ").toLowerCase()
  return APP_ICONS.find((icon) => icon.keywords.test(text))?.path ?? null
}

function getInitials(title: string): string {
  const words = title
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter(Boolean)

  return (words.length > 1 ? words[0][0] + words[1][0] : title.slice(0, 2)).toUpperCase()
}
