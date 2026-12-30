import { imageMetadata } from "astro/assets/utils"
import logger from "@/lib/logger"
import { fetchWithTimeout } from "@/lib/services/fetch-with-timeout"

export interface Screenshot {
  url: string
  alt: string
  width: number
  height: number
}

interface ReadmeImage {
  url: string
  alt: string
}

const RAW_HOST = "raw.githubusercontent.com"
const UPLOAD_HOST = "user-images.githubusercontent.com"
const TOO_MANY_REQUESTS = 429
const MAX_SCREENSHOTS = 6
const MAX_IMAGES_CHECKED = 20
const MAX_IMAGE_BYTES = 2_000_000
const MAX_README_LENGTH = 200_000
// An image's size is written near the start of its file.
const HEADER_BYTES = 65_536

// Taller than any icon or banner, but not a picture of a whole scrolled page.
const MIN_WIDTH = 300
const MIN_RATIO = 1.5
const MAX_RATIO = 2.6

// Lengths are limited so a badly formed README can't keep these searching for long.
const HIDDEN_PARTS = /<!--[\s\S]*?(?:-->|$)|```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g
const IMAGES = /!\[([^\]]{0,300})\]\(\s{0,10}<?([^\s)>]{1,2000})>?(?:\s{1,10}["'][^)]{0,300})?\)|<img\b[^<>]{0,2000}>/gi

/** The upright images in a project's README. Undefined when they could not be loaded. */
export async function getScreenshots(owner: string, repo: string): Promise<Screenshot[] | undefined> {
  const root = `https://${RAW_HOST}/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/HEAD/`

  try {
    const readme = await fetchFile(`${root}README.md`)
    if (!readme) {
      return []
    }

    const text = (await readme.text()).slice(0, MAX_README_LENGTH)
    const images = findReadmeImages(text, root).slice(0, MAX_IMAGES_CHECKED)
    const results = await Promise.allSettled(images.map(toScreenshot))
    const screenshots = results.flatMap((result) => (result.status === "fulfilled" && result.value ? [result.value] : []))

    const failure = results.find((result) => result.status === "rejected")
    if (failure && screenshots.length === 0) {
      throw failure.reason
    }
    return screenshots.slice(0, MAX_SCREENSHOTS)
  } catch (error) {
    logger.warn(`Could not load screenshots for ${repo}`, error)
    return undefined
  }
}

export function findReadmeImages(readme: string, root: string): ReadmeImage[] {
  const images = [...readme.replace(HIDDEN_PARTS, "").matchAll(IMAGES)].flatMap(([tag, alt, source]) => {
    const url = toFileUrl(source ?? getAttribute(tag, "src"), root)
    return url ? [{ url, alt: (alt ?? getAttribute(tag, "alt")).trim() }] : []
  })

  const firstByUrl = new Map(images.toReversed().map((image) => [image.url, image]))
  return images.filter((image) => firstByUrl.get(image.url) === image)
}

/** Only files on GitHub itself, so a README can't make the site load images from anywhere else. */
function toFileUrl(source: string, root: string): string | null {
  if (!source || !URL.canParse(source, root)) {
    return null
  }

  const url = new URL(source, root)
  const hasLoginOrPort = Boolean(url.username || url.password || url.port)
  if (url.protocol !== "https:" || hasLoginOrPort || /\.(gif|svg)$/i.test(url.pathname)) {
    return null
  }
  if (url.hostname === RAW_HOST || url.hostname === UPLOAD_HOST) {
    return url.href
  }
  if (url.hostname !== "github.com") {
    return null
  }

  const file = url.pathname.match(/^\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/)
  if (file) {
    return `https://${RAW_HOST}/${file[1]}/${file[2]}`
  }
  return url.pathname.startsWith("/user-attachments/assets/") ? url.href : null
}

function getAttribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))
  return (match?.[1] ?? match?.[2] ?? "").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&")
}

async function toScreenshot({ url, alt }: ReadmeImage): Promise<Screenshot | null> {
  const response = await fetchFile(url, { Range: `bytes=0-${HEADER_BYTES - 1}` })
  if (!response || getFileSize(response) > MAX_IMAGE_BYTES) {
    await response?.body?.cancel()
    return null
  }

  const size = await readImageSize(response, url)
  if (!size) {
    return null
  }

  const ratio = size.height / size.width
  const isScreen = size.width >= MIN_WIDTH && ratio >= MIN_RATIO && ratio <= MAX_RATIO
  return isScreen ? { url, alt, ...size } : null
}

async function readImageSize(response: Response, url: string) {
  const header = new Uint8Array(await response.arrayBuffer())
  try {
    const { width, height } = await imageMetadata(header, url)
    return { width, height }
  } catch {
    // Not an image, or a kind browsers can't show.
    return null
  }
}

function getFileSize(response: Response): number {
  const total = response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length")
  return Number(total ?? 0)
}

/** Null when the file can't be had. Throws when GitHub has a problem, so earlier results stay in use. */
async function fetchFile(url: string, headers: HeadersInit = {}): Promise<Response | null> {
  const response = await fetchWithTimeout(url, { headers, cache: "no-store" })
  const isRefused = response.status >= 400 && response.status < 500 && response.status !== TOO_MANY_REQUESTS
  if (isRefused) {
    return null
  }
  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`)
  }
  return response
}
