import { strict as assert } from "node:assert"
import { test } from "node:test"
import { readContent, refreshContent, type ContentSource } from "@/lib/services/content-store"
import type { PinnedRepo } from "@/lib/services/github-repositories"
import { keepKnownDetails } from "@/lib/services/site-content"

function createSource(name: string, load: () => Promise<string[]>): ContentSource<string[]> {
  return { name, load, fallback: [] }
}

test("readContent loads once and reuses the stored copy while it is fresh", async () => {
  let loads = 0
  const source = createSource("reuse", async () => [`load ${++loads}`])

  await readContent(source)
  const second = await readContent(source)

  assert.deepEqual(second, { value: ["load 1"], isComplete: true })
})

test("readContent serves the last good copy when a stale source fails", async (t) => {
  await refreshContent(createSource("outage", async () => ["good"]))
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 2 * 60 * 60 * 1000 })

  const result = await readContent(createSource("outage", async () => Promise.reject(new Error("down"))))

  assert.deepEqual(result, { value: ["good"], isComplete: true })
})

test("readContent reports incomplete content when nothing was ever stored", async () => {
  const result = await readContent(createSource("never", async () => Promise.reject(new Error("down"))))

  assert.deepEqual(result, { value: [], isComplete: false })
})

test("refreshContent throws when the source fails", async () => {
  await assert.rejects(refreshContent(createSource("refresh", async () => Promise.reject(new Error("down")))))
})

test("keepKnownDetails restores languages and topics GitHub refused to send", () => {
  const known: PinnedRepo = {
    title: "App",
    description: "",
    languages: { Dart: 10 },
    topics: ["flutter"],
    githubUrl: "https://github.com/user/app",
    liveUrl: null,
    stars: 1,
    forks: 0,
  }

  const [repo] = keepKnownDetails([{ ...known, languages: {}, topics: [], stars: 5 }], [known])

  assert.deepEqual(repo, { ...known, stars: 5 })
})
