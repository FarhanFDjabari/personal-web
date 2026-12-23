import type { BlogPost } from "@/lib/model/blog-post"

const FETCH_TIMEOUT_MS = 15000
const WORDS_PER_MINUTE = 200
const SNIPPET_LENGTH = 240

interface FeedItem {
  title: string
  link: string
  pubDate: string
  description: string
  content?: string
  categories?: string[]
}

interface FeedResponse {
  status: string
  message?: string
  items?: FeedItem[]
}

const HTML_ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&amp;": "&",
}

export async function getMediumPosts(username: string): Promise<BlogPost[]> {
  const feedUrl = `https://medium.com/feed/@${username}`
  const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw new Error(`Medium feed returned ${response.status}`)
  }

  const feed: FeedResponse = await response.json()
  if (feed.status !== "ok") {
    throw new Error(`Medium feed failed: ${feed.message || "unknown error"}`)
  }

  return (feed.items ?? []).filter((item) => item.link.startsWith("https://")).map(toBlogPost)
}

function toBlogPost(item: FeedItem): BlogPost {
  const text = toPlainText(item.content || item.description)

  return {
    title: toPlainText(item.title),
    link: item.link,
    publishedAt: new Date(`${item.pubDate.replace(" ", "T")}Z`).toISOString(),
    snippet: truncateAtWord(text),
    categories: item.categories ?? [],
    readTime: Math.max(1, Math.ceil(text.split(" ").length / WORDS_PER_MINUTE)),
  }
}

function truncateAtWord(text: string): string {
  return text.length > SNIPPET_LENGTH ? `${text.slice(0, SNIPPET_LENGTH).replace(/\s+\S*$/, "")}…` : text
}

function toPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);/g, (entity) => HTML_ENTITIES[entity])
    .replace(/\s+/g, " ")
    .trim()
}
