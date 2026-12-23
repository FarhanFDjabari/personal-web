import { strict as assert } from "node:assert"
import { test } from "node:test"
import { getLanguageShares, toProjectApps } from "@/lib/project-apps"
import type { PinnedRepo } from "@/lib/services/github-repositories"

function createRepo(overrides: Partial<PinnedRepo> = {}): PinnedRepo {
  return {
    title: "Sample",
    description: "Sample project",
    languages: { Kotlin: 100 },
    topics: [],
    githubUrl: "https://github.com/user/sample",
    liveUrl: null,
    stars: 0,
    forks: 0,
    ...overrides,
  }
}

test("getLanguageShares groups languages under five percent as other", () => {
  const shares = getLanguageShares({ Dart: 930, "C++": 40, CMake: 30 })

  assert.deepEqual(shares, [
    { name: "Dart", percent: 93 },
    { name: null, percent: 7 },
  ])
})

test("getLanguageShares returns nothing when languages are unknown", () => {
  assert.deepEqual(getLanguageShares({}), [])
})

test("getLanguageShares does not add an other group for rounding differences", () => {
  const shares = getLanguageShares({ Kotlin: 1, Swift: 1, Dart: 1 })

  assert.equal(shares.length, 3)
  assert.ok(shares.every((share) => share.name !== null))
})

test("toProjectApps gives every pinned project a different color", () => {
  const repos = Array.from({ length: 6 }, (_, index) =>
    createRepo({ title: `Repo${index}`, githubUrl: `https://github.com/user/repo${index}` }),
  )

  const colors = toProjectApps(repos).map((app) => app.color)

  assert.equal(new Set(colors).size, repos.length)
})

test("toProjectApps picks an icon from the project topics", () => {
  const [app] = toProjectApps([createRepo({ title: "Thing", topics: ["bluetooth-le"] })])

  assert.ok(app.iconPath)
})

test("toProjectApps falls back to initials when no icon matches", () => {
  const [camelCase, dashed, single] = toProjectApps([
    createRepo({ title: "WorkQuotes", githubUrl: "https://github.com/user/a" }),
    createRepo({ title: "kalm-app", githubUrl: "https://github.com/user/b" }),
    createRepo({ title: "Publico", githubUrl: "https://github.com/user/c" }),
  ])

  assert.equal(camelCase.iconPath, null)
  assert.equal(camelCase.initials, "WQ")
  assert.equal(dashed.initials, "KA")
  assert.equal(single.initials, "PU")
})
