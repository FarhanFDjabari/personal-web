import { strict as assert } from "node:assert"
import { afterEach, test } from "node:test"
import { findReadmeImages, getScreenshots } from "@/lib/services/readme-screenshots"

const originalFetch = globalThis.fetch
const RAW = "https://raw.githubusercontent.com/user/app/HEAD/"

afterEach(() => {
  globalThis.fetch = originalFetch
})

/** The first bytes of a PNG, which hold its size. */
function createPng(width: number, height: number): Uint8Array<ArrayBuffer> {
  const png = Buffer.alloc(64)
  png.write("\x89PNG\r\n\x1a\n", 0, "latin1")
  png.writeUInt32BE(13, 8)
  png.write("IHDR", 12, "latin1")
  png.writeUInt32BE(width, 16)
  png.writeUInt32BE(height, 20)
  return new Uint8Array(png)
}

function mockFiles(files: Record<string, string | Uint8Array<ArrayBuffer> | Response>) {
  globalThis.fetch = async (input) => {
    const file = files[String(input).replace(RAW, "")]
    return file instanceof Response ? file : new Response(file ?? "Not found", { status: file === undefined ? 404 : 200 })
  }
}

test("findReadmeImages finds Markdown and HTML images in order", () => {
  const images = findReadmeImages(
    `# App\n![Home screen](docs/home.png "Home")\n<img alt="Tom &amp; Jerry" width="200" src='./docs/chat.png'>\n![](docs/with%20space.png)`,
    RAW,
  )

  assert.deepEqual(images, [
    { url: `${RAW}docs/home.png`, alt: "Home screen" },
    { url: `${RAW}docs/chat.png`, alt: "Tom & Jerry" },
    { url: `${RAW}docs/with%20space.png`, alt: "" },
  ])
})

test("findReadmeImages turns GitHub page links into file links and lists each image once", () => {
  const images = findReadmeImages(
    "![A](https://github.com/user/app/blob/main/a.png?raw=true)\n![A](https://github.com/user/app/blob/main/a.png)",
    RAW,
  )

  assert.deepEqual(images, [{ url: "https://raw.githubusercontent.com/user/app/main/a.png", alt: "A" }])
})

test("findReadmeImages ignores GIFs, code examples, comments and images outside GitHub", () => {
  const readme = [
    "![Animation](demo.gif)",
    "```md\n![Example](example.png)\n```",
    "<!-- ![Old](old.png) -->",
    "![Badge](https://img.shields.io/badge.png)",
    "![Lookalike](https://github.com.example.com/a.png)",
    "![Insecure](http://github.com/user/app/raw/main/a.png)",
    "![Script](javascript:alert(1))",
  ].join("\n")

  assert.deepEqual(findReadmeImages(readme, RAW), [])
})

test("getScreenshots keeps only upright images big enough to be a phone screen", async () => {
  mockFiles({
    "README.md": "![Home](home.png) ![Banner](banner.png) ![Icon](icon.png) ![Tiny](tiny.png) ![Long](long.png) ![Gone](gone.png)",
    "home.png": createPng(720, 1520),
    "banner.png": createPng(1154, 804),
    "icon.png": createPng(512, 512),
    "tiny.png": createPng(90, 190),
    "long.png": createPng(400, 4000),
  })

  assert.deepEqual(await getScreenshots("user", "app"), [{ url: `${RAW}home.png`, alt: "Home", width: 720, height: 1520 }])
})

test("getScreenshots shows at most six", async () => {
  const names = Array.from({ length: 9 }, (_, index) => `${index}.png`)
  mockFiles({
    "README.md": names.map((name) => `![${name}](${name})`).join("\n"),
    ...Object.fromEntries(names.map((name) => [name, createPng(720, 1520)])),
  })

  const screenshots = await getScreenshots("user", "app")

  assert.deepEqual(screenshots?.map((screenshot) => screenshot.alt), names.slice(0, 6))
})

test("getScreenshots skips images that are too heavy for a phone", async () => {
  mockFiles({
    "README.md": "![Huge](huge.png)",
    "huge.png": new Response(createPng(720, 1520), {
      status: 206,
      headers: { "content-range": "bytes 0-65535/37076992" },
    }),
  })

  assert.deepEqual(await getScreenshots("user", "app"), [])
})

test("getScreenshots tells a missing README apart from a failed request", async () => {
  mockFiles({})
  assert.deepEqual(await getScreenshots("user", "app"), [])

  mockFiles({ "README.md": new Response("", { status: 500 }) })
  assert.equal(await getScreenshots("user", "app"), undefined)

  mockFiles({ "README.md": "![Home](home.png)", "home.png": new Response("", { status: 503 }) })
  assert.equal(await getScreenshots("user", "app"), undefined)
})

test("getScreenshots keeps the good images when another one fails or has an odd address", async () => {
  mockFiles({
    "README.md":
      "![Home](home.png) ![Broken](broken.png) ![Login](https://u:p@raw.githubusercontent.com/a.png) ![Port](https://raw.githubusercontent.com:22/a.png)",
    "home.png": createPng(720, 1520),
    "broken.png": new Response("", { status: 503 }),
  })

  const screenshots = await getScreenshots("user", "app")

  assert.deepEqual(screenshots?.map((screenshot) => screenshot.alt), ["Home"])
})

test("findReadmeImages ignores addresses with a login or port", () => {
  const readme = "![Login](https://u:p@raw.githubusercontent.com/a.png) ![Port](https://raw.githubusercontent.com:22/a.png)"

  assert.deepEqual(findReadmeImages(readme, RAW), [])
})

test("getScreenshots reads a hostile README quickly", async () => {
  const MAX_MS = 2000
  const links = Array.from({ length: 40_000 }, (_, index) => `![](${index}.gif.png)`).join("")

  for (const readme of ["![".repeat(200_000), "<img ".repeat(100_000), '![](a "'.repeat(100_000), "<!--".repeat(100_000), links]) {
    mockFiles({ "README.md": readme })
    const start = performance.now()
    await getScreenshots("user", "app")
    const duration = performance.now() - start
    assert.ok(duration < MAX_MS, `${readme.slice(0, 8)} took ${Math.round(duration)} ms`)
  }
})
