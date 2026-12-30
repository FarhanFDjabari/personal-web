import logger from "@/lib/logger"
import { fetchWithTimeout } from "@/lib/services/fetch-with-timeout"
import { getScreenshots, type Screenshot } from "@/lib/services/readme-screenshots"

interface PinnedRepo {
  title: string
  description: string
  languages: Record<string, number>
  topics: string[]
  githubUrl: string
  liveUrl: string | null
  stars: number
  forks: number
  /** Missing when they could not be loaded. */
  screenshots?: Screenshot[]
}

interface PinnedRepoResponse {
  name: string
  author: string
  description: string
  language: string
  languageColor: string
  stars: number
  forks: number
  website?: string
  url?: string
  topics?: string[]
}

interface GitHubRepoDetail {
  name: string
  description: string | null
  html_url: string
  topics: string[]
  languages_url: string
  stargazers_count: number
  forks_count: number
  homepage: string | null
}

interface GraphQLPinnedNode {
  name: string
  owner: { login: string }
  description: string | null
  primaryLanguage: { name: string; color: string } | null
  stargazerCount: number
  forkCount: number
  homepageUrl: string | null
  url: string
  repositoryTopics: { nodes: Array<{ topic: { name: string } }> | null }
}

let githubHeadersLogged = false

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN
  if (token && !githubHeadersLogged) {
    logger.info("Using authenticated GitHub API requests")
    githubHeadersLogged = true
  }
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    Accept: "application/vnd.github+json",
    "User-Agent": "Portfolio-Bot/1.0",
  }
}

function fallbackRepo(pinnedRepo: PinnedRepoResponse): PinnedRepo {
  return {
    title: pinnedRepo.name.charAt(0).toUpperCase() + pinnedRepo.name.slice(1),
    description: pinnedRepo.description || "No description available",
    languages: {},
    topics: pinnedRepo.topics || [],
    githubUrl: `https://github.com/${encodeURIComponent(pinnedRepo.author)}/${encodeURIComponent(pinnedRepo.name)}`,
    liveUrl: normalizeUrl(pinnedRepo.website),
    stars: pinnedRepo.stars,
    forks: pinnedRepo.forks,
  }
}

export { type PinnedRepo }

export async function getPinnedRepositories(username: string): Promise<PinnedRepo[]> {
  logger.info("Fetching GitHub repositories", { username })

  let pinnedRepos: PinnedRepoResponse[]

  try {
    pinnedRepos = await fetchPinnedFromBerrySauce(username)
  } catch (error) {
    logger.warn("pinned.berrysauce.dev failed, falling back to GitHub GraphQL", { username, error })
    try {
      pinnedRepos = await fetchPinnedViaGraphQL(username)
    } catch (graphqlError) {
      logger.error("GitHub GraphQL fallback also failed", { username, error: graphqlError })
      throw new Error("All pinned repo sources exhausted")
    }
  }

  if (!Array.isArray(pinnedRepos) || pinnedRepos.length === 0) {
    logger.warn("No pinned repositories found", { username })
    return []
  }

  const detailedRepos = await Promise.all(
    pinnedRepos.map(async (pinnedRepo) => {
      const [details, screenshots] = await Promise.all([
        fetchRepoDetails(pinnedRepo),
        getScreenshots(pinnedRepo.author, pinnedRepo.name),
      ])
      return { ...details, screenshots }
    }),
  )

  logger.info("Successfully fetched GitHub repositories", {
    username,
    repoCount: detailedRepos.length,
  })

  return detailedRepos
}

async function fetchRepoDetails(pinnedRepo: PinnedRepoResponse): Promise<PinnedRepo> {
  try {
    const repoResponse = await fetchWithTimeout(
      `https://api.github.com/repos/${encodeURIComponent(pinnedRepo.author)}/${encodeURIComponent(pinnedRepo.name)}`,
      {
        headers: githubHeaders(),
        cache: "no-store",
      },
    )

    if (!repoResponse.ok) {
      logger.warn(`Failed to fetch details for ${pinnedRepo.name}`, {
        status: repoResponse.status,
        statusText: repoResponse.statusText,
      })
      return fallbackRepo(pinnedRepo)
    }

    const repoDetail: GitHubRepoDetail = await repoResponse.json()
    const languages = await fetchRepoLanguages(repoDetail.languages_url, pinnedRepo)

    return {
      title: repoDetail.name.charAt(0).toUpperCase() + repoDetail.name.slice(1),
      description: repoDetail.description || "No description available",
      languages,
      topics: repoDetail.topics,
      githubUrl: repoDetail.html_url,
      liveUrl: normalizeUrl(repoDetail.homepage || pinnedRepo.website),
      stars: repoDetail.stargazers_count,
      forks: repoDetail.forks_count,
    }
  } catch (error) {
    logger.error(`Error fetching details for ${pinnedRepo.name}`, error)
    return fallbackRepo(pinnedRepo)
  }
}

async function fetchPinnedFromBerrySauce(username: string): Promise<PinnedRepoResponse[]> {
  const response = await fetchWithTimeout(
    `https://pinned.berrysauce.dev/get/${username}`,
    {
      headers: {
        "User-Agent": "Portfolio-Bot/1.0",
      },
      cache: "no-store",
    },
  )

  if (!response.ok) {
    throw new Error(`BerrySauce returned ${response.status}`)
  }

  return response.json()
}

async function fetchPinnedViaGraphQL(username: string): Promise<PinnedRepoResponse[]> {
  const token = process.env.GITHUB_TOKEN
  if (!token) {
    throw new Error("GITHUB_TOKEN not configured, cannot use GraphQL")
  }

  const query = `
    query($username: String!) {
      user(login: $username) {
        pinnedItems(first: 6, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              owner { login }
              description
              primaryLanguage { name color }
              stargazerCount
              forkCount
              homepageUrl
              url
              repositoryTopics(first: 10) {
                nodes { topic { name } }
              }
            }
          }
        }
      }
    }
  `

  const response = await fetchWithTimeout(
    "https://api.github.com/graphql",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "Portfolio-Bot/1.0",
      },
      body: JSON.stringify({ query, variables: { username } }),
      cache: "no-store",
    },
  )

  if (!response.ok) {
    throw new Error(`GraphQL returned ${response.status}`)
  }

  const result = await response.json()

  if (result.errors) {
    logger.error("GraphQL errors", result.errors)
    throw new Error(`GraphQL error: ${result.errors[0]?.message}`)
  }

  const nodes = result.data?.user?.pinnedItems?.nodes
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return []
  }

  return nodes.map((node: GraphQLPinnedNode) => ({
    name: node.name,
    author: node.owner.login,
    description: node.description || "",
    language: node.primaryLanguage?.name || "",
    languageColor: node.primaryLanguage?.color || "",
    stars: node.stargazerCount,
    forks: node.forkCount,
    website: node.homepageUrl || undefined,
    url: node.url,
    topics: node.repositoryTopics?.nodes?.map((t) => t.topic.name) || [],
  }))
}

async function fetchRepoLanguages(languagesUrl: string, pinnedRepo: PinnedRepoResponse): Promise<Record<string, number>> {
  try {
    const languagesResponse = await fetchWithTimeout(languagesUrl, {
      headers: githubHeaders(),
      cache: "no-store",
    })

    if (!languagesResponse.ok) {
      logger.warn(`Failed to fetch languages for ${pinnedRepo.name}`, {
        status: languagesResponse.status,
        statusText: languagesResponse.statusText,
      })
      return {}
    }

    return languagesResponse.json()
  } catch (error) {
    logger.warn(`Error fetching languages for ${pinnedRepo.name}`, error)
    return {}
  }
}

function normalizeUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`
}
