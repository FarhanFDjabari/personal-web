import { strict as assert } from "node:assert"
import { afterEach, test } from "node:test"
import { getMediumPosts } from "@/lib/services/medium-posts"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

function mockFeed(body: unknown, status = 200) {
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status })
}

test("getMediumPosts turns feed items into plain-text posts", async () => {
  mockFeed({
    status: "ok",
    items: [
      {
        title: "Coil &amp; Kotlin",
        link: "https://medium.com/p/1",
        pubDate: "2025-06-15 03:02:22",
        description: "<p>Short</p>",
        content: `<h3>Intro</h3><p>${"word ".repeat(399)}</p>`,
        categories: ["kotlin"],
      },
    ],
  })

  const [post] = await getMediumPosts("someone")

  assert.equal(post.title, "Coil & Kotlin")
  assert.equal(post.publishedAt, "2025-06-15T03:02:22.000Z")
  assert.equal(post.readTime, 2)
  assert.ok(post.snippet.startsWith("Intro word"))
  assert.ok(!post.snippet.includes("<"))
  assert.ok(post.snippet.endsWith("word…"))
})

test("getMediumPosts throws when the feed service reports an error", async () => {
  mockFeed({ status: "error", message: "rate limited" })

  await assert.rejects(getMediumPosts("someone"), /rate limited/)
})

test("getMediumPosts throws when the request fails", async () => {
  mockFeed({}, 500)

  await assert.rejects(getMediumPosts("someone"), /500/)
})

test("getMediumPosts leaves out items whose link is not a web address", async () => {
  const item = { title: "Post", pubDate: "2025-06-15 03:02:22", description: "Text", content: "", categories: [] }
  mockFeed({
    status: "ok",
    items: [
      { ...item, link: "javascript:alert(1)" },
      { ...item, link: "https://medium.com/p/1" },
    ],
  })

  const posts = await getMediumPosts("someone")

  assert.deepEqual(
    posts.map((post) => post.link),
    ["https://medium.com/p/1"],
  )
})
