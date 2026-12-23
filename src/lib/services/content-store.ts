import { getCache } from "@vercel/functions"
import logger from "@/lib/logger"

const NAMESPACE = "personal-web-content"
const KEEP_SECONDS = 30 * 24 * 60 * 60
// Slightly shorter than the hourly page refresh, so every refresh loads new data.
const FRESH_MS = 55 * 60 * 1000

interface StoredContent<T> {
  value: T
  savedAt: number
}

export interface ContentSource<T> {
  name: string
  load: (previous: T | undefined) => Promise<T>
  fallback: T
}

export interface ContentResult<T> {
  value: T
  /** False when the source failed and nothing had been stored before. */
  isComplete: boolean
}

export async function readContent<T>(source: ContentSource<T>): Promise<ContentResult<T>> {
  const stored = await getStored<T>(source.name)
  if (stored && Date.now() - stored.savedAt < FRESH_MS) {
    return { value: stored.value, isComplete: true }
  }

  try {
    return { value: await loadAndStore(source, stored?.value), isComplete: true }
  } catch (error) {
    logger.error(`${source.name} unavailable`, error)
    return stored ? { value: stored.value, isComplete: true } : { value: source.fallback, isComplete: false }
  }
}

/** Loads a source now, ignoring how fresh the stored copy is. Throws when the source fails. */
export async function refreshContent<T>(source: ContentSource<T>): Promise<T> {
  return loadAndStore(source, (await getStored<T>(source.name))?.value)
}

async function loadAndStore<T>(source: ContentSource<T>, previous: T | undefined): Promise<T> {
  const value = await source.load(previous)
  try {
    const entry: StoredContent<T> = { value, savedAt: Date.now() }
    await getCache({ namespace: NAMESPACE }).set(source.name, entry, { ttl: KEEP_SECONDS })
  } catch (error) {
    logger.error(`Could not store ${source.name}`, error)
  }
  return value
}

async function getStored<T>(name: string): Promise<StoredContent<T> | undefined> {
  try {
    return ((await getCache({ namespace: NAMESPACE }).get(name)) as StoredContent<T> | null) ?? undefined
  } catch (error) {
    logger.error(`Could not read stored ${name}`, error)
    return undefined
  }
}
