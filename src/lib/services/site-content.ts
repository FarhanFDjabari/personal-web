import profileData from "../../../data/profile.json"
import { GITHUB_USERNAME, MEDIUM_USERNAME } from "@/lib/constants"
import type { BlogPost } from "@/lib/model/blog-post"
import type { PersonalProfile } from "@/lib/model/profile"
import { readContent, refreshContent, type ContentSource } from "@/lib/services/content-store"
import { getPinnedRepositories, type PinnedRepo } from "@/lib/services/github-repositories"
import { getMediumPosts } from "@/lib/services/medium-posts"
import { getProfile } from "@/lib/services/profile-store"

const projectsSource: ContentSource<PinnedRepo[]> = {
  name: "projects",
  load: async (previous) => keepKnownDetails(await getPinnedRepositories(GITHUB_USERNAME), previous),
  fallback: [],
}

const postsSource: ContentSource<BlogPost[]> = {
  name: "posts",
  load: () => getMediumPosts(MEDIUM_USERNAME),
  fallback: [],
}

const profileSource: ContentSource<PersonalProfile> = {
  name: "profile",
  load: getProfile,
  fallback: profileData as PersonalProfile,
}

export async function getHomeContent() {
  const [profile, projects, posts] = await Promise.all([
    readContent(profileSource),
    readContent(projectsSource),
    readContent(postsSource),
  ])

  return {
    profile: profile.value,
    projects: projects.value,
    posts: posts.value,
    isComplete: profile.isComplete && projects.isComplete && posts.isComplete,
  }
}

export const getPosts = () => readContent(postsSource)

/** Publishes the imported profile itself, because Blob can serve the old file for a minute after an overwrite. */
export const publishProfile = (profile: PersonalProfile) =>
  refreshContent({ ...profileSource, load: async () => profile })

export async function refreshProjectsAndPosts() {
  const [projects, posts] = await Promise.allSettled([refreshContent(projectsSource), refreshContent(postsSource)])

  return {
    projectCount: projects.status === "fulfilled" ? projects.value.length : null,
    postCount: posts.status === "fulfilled" ? posts.value.length : null,
  }
}

/** GitHub can rate-limit the detail requests, so what was loaded earlier stays in use. */
export function keepKnownDetails(repos: PinnedRepo[], previous: PinnedRepo[] = []): PinnedRepo[] {
  return repos.map((repo) => {
    const known = previous.find((item) => item.githubUrl === repo.githubUrl)
    const hasDetails = Object.keys(repo.languages).length > 0
    const details = known && !hasDetails ? { languages: known.languages, topics: known.topics } : {}
    return { ...repo, ...details, screenshots: repo.screenshots ?? known?.screenshots }
  })
}
