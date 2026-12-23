import { strict as assert } from "node:assert"
import { afterEach, test } from "node:test"
import { getPinnedRepositories } from "@/lib/services/github-repositories"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

const pinned = { name: "kalm-app", author: "user", description: "Kalm", language: "Dart", languageColor: "", stars: 2, forks: 1 }

function mockFetch(routes: Record<string, unknown>) {
  globalThis.fetch = async (input) => {
    const url = String(input)
    const match = Object.keys(routes).find((route) => url.includes(route))
    return match ? new Response(JSON.stringify(routes[match])) : new Response("{}", { status: 500 })
  }
}

test("getPinnedRepositories keeps language sizes and topics separate", async () => {
  mockFetch({
    "pinned.berrysauce.dev": [pinned],
    "/languages": { Dart: 900, HTML: 100 },
    "/repos/user/kalm-app": {
      name: "kalm-app",
      description: "Mental health app",
      html_url: "https://github.com/user/kalm-app",
      topics: ["flutter"],
      languages_url: "https://api.github.com/repos/user/kalm-app/languages",
      stargazers_count: 2,
      forks_count: 1,
      homepage: "kalm.example.com",
    },
  })

  const [repo] = await getPinnedRepositories("user")

  assert.deepEqual(repo.languages, { Dart: 900, HTML: 100 })
  assert.deepEqual(repo.topics, ["flutter"])
  assert.equal(repo.title, "Kalm-app")
  assert.equal(repo.liveUrl, "https://kalm.example.com")
})

test("getPinnedRepositories still lists a project when its details cannot be loaded", async () => {
  mockFetch({ "pinned.berrysauce.dev": [pinned] })

  const [repo] = await getPinnedRepositories("user")

  assert.equal(repo.githubUrl, "https://github.com/user/kalm-app")
  assert.deepEqual(repo.languages, {})
})
