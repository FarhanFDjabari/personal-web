import { findProjectIcon } from "@/lib/project-icons"
import type { PinnedRepo } from "@/lib/services/github-repositories"
import type { Screenshot } from "@/lib/services/readme-screenshots"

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
  iconPath: string
  languages: LanguageShare[]
  screenshots: Screenshot[]
}

const MIN_LANGUAGE_PERCENT = 5
const MAX_TOPICS = 3

// Every color keeps white text at or above 4.5:1 contrast.
const APP_COLORS = ["#c9343a", "#0b7a63", "#6a3bd6", "#a85600", "#0a66cf", "#3b4263", "#b02a78", "#00707f"]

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
    iconPath: findProjectIcon(repo),
    languages: getLanguageShares(repo.languages),
    screenshots: repo.screenshots ?? [],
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
