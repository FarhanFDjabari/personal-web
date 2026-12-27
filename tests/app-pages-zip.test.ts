import { strict as assert } from "node:assert"
import { Buffer } from "node:buffer"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { checkAppPages } from "../scripts/app-pages-zip"

const site = {
  publicFiles: new Set(["app-pages/style.css", "expense-tracker/index.html", "favicon.ico"]),
  routes: new Set(["index", "blog", "admin"]),
}

const head = '<head><base href="/notes/"><link rel="stylesheet" href="../app-pages/style.css"></head>'
const validFiles: Record<string, string> = {
  "notes/index.html": `${head}<img src="icon.svg"><a href="privacy/">Privacy</a><a href="https://example.com">Out</a>`,
  "notes/privacy/index.html": `${head}<h2 id="data">Data</h2><a href="./">Home</a><a href="privacy/#data">Data</a>`,
  "notes/icon.svg": '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
}

const check = (changes: Record<string, string> = {}) =>
  checkAppPages(
    Object.entries({ ...validFiles, ...changes }).map(([name, content]) => ({ name, data: Buffer.from(content) })),
    site,
  )

const withHome = (body: string) => check({ "notes/index.html": head + body })

function assertProblem(result: ReturnType<typeof check>, expected: RegExp) {
  assert.ok(
    result.problems.some((problem) => expected.test(problem)),
    `expected ${expected} in ${JSON.stringify(result.problems)}`,
  )
}

test("checkAppPages accepts a complete app and names its folder", () => {
  const result = check()

  assert.deepEqual(result.problems, [])
  assert.equal(result.app, "notes")
  assert.equal(result.files.length, 3)
})

test("checkAppPages accepts the Expense Tracker pages that are live", () => {
  const publicDir = join(import.meta.dirname, "../public")
  const entries = ["app-pages", "expense-tracker"].flatMap((folder) =>
    readdirSync(join(publicDir, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .map((path) => ({ name: path.slice(publicDir.length + 1), data: readFileSync(path) })),
  )

  assert.ok(existsSync(join(publicDir, "expense-tracker/index.html")))
  assert.deepEqual(checkAppPages(entries, site).problems, [])
})

test("checkAppPages leaves out the files macOS adds to a zip", () => {
  const result = check({ "__MACOSX/notes/._index.html": "x", "notes/.DS_Store": "x" })

  assert.deepEqual(result.problems, [])
  assert.equal(result.files.length, 3)
})

test("checkAppPages rejects paths that leave the app folder", () => {
  assertProblem(check({ "notes/../../package.json": "{}" }), /unsafe path/)
  assertProblem(check({ "/notes/a.css": "" }), /unsafe path/)
  assertProblem(check({ "notes\\a.css": "" }), /unsafe path/)
})

test("checkAppPages needs exactly one app folder", () => {
  assertProblem(check({ "other/index.html": "" }), /one app folder/)
  assertProblem(checkAppPages([], site), /one app folder/)
})

test("checkAppPages rejects an app name that is already a page of the site", () => {
  const entries = Object.entries(validFiles).map(([name, content]) => ({
    name: name.replace("notes", "blog"),
    data: Buffer.from(content.replaceAll("/notes/", "/blog/")),
  }))

  assertProblem(checkAppPages(entries, site), /already a page/)
})

test("checkAppPages needs both pages and the base address", () => {
  const entries = [{ name: "notes/index.html", data: Buffer.from("<head></head>") }]

  const result = checkAppPages(entries, site)

  assertProblem(result, /notes\/privacy\/index\.html is missing/)
  assertProblem(result, /notes\/index\.html: .*<base href="\/notes\/">/)
})

test("checkAppPages needs the base address before the first link", () => {
  assertProblem(
    check({ "notes/index.html": '<link rel="icon" href="icon.svg"><base href="/notes/">' }),
    /<base href="\/notes\/">/,
  )
})

test("checkAppPages rejects scripts in every form", () => {
  assertProblem(withHome("<script>1</script>"), /<script>/)
  assertProblem(withHome('<img src="icon.svg" onload="x()">'), /onload/)
  assertProblem(withHome('<a href="javascript:x()">x</a>'), /javascript:/)
  assertProblem(check({ "notes/icon.svg": "<svg><script>1</script></svg>" }), /icon\.svg: .*<script>/)
  assertProblem(check({ "notes/app.js": "1" }), /app\.js: .*type/)
})

test("checkAppPages rejects forms, frames and automatic redirects", () => {
  assertProblem(withHome("<form></form>"), /<form>/)
  assertProblem(withHome('<iframe src="privacy/"></iframe>'), /<iframe>/)
  assertProblem(withHome('<meta http-equiv="refresh" content="0;url=https://example.com">'), /refresh/)
})

test("checkAppPages rejects files loaded from another site", () => {
  assertProblem(withHome('<img src="https://example.com/a.png">'), /loads https:\/\/example\.com\/a\.png/)
  assertProblem(withHome('<img src="//example.com/a.png">'), /loads \/\/example\.com\/a\.png/)
  assertProblem(withHome('<img srcset="icon.svg 1x, https://example.com/b.png 2x">'), /loads https:\/\/example\.com\/b\.png/)
  assertProblem(withHome('<link rel="stylesheet" href="https://example.com/a.css">'), /loads/)
  assertProblem(withHome("<style>a { background: url(https://example.com/a.png) }</style>"), /loads/)
  assertProblem(check({ "notes/app.css": '@import "https://example.com/a.css";' }), /app\.css: loads/)
})

test("checkAppPages allows a canonical address and ignores comments", () => {
  const result = withHome(
    '<link rel="canonical" href="https://www.djabari-dev.my.id/notes/"><!-- <script src="https://example.com"></script> -->',
  )

  assert.deepEqual(result.problems, [])
})

test("checkAppPages rejects links to files that are not there", () => {
  assertProblem(withHome('<img src="Icon.svg">'), /Icon\.svg is missing/)
  assertProblem(withHome('<a href="/unknown/">x</a>'), /unknown\/ is missing/)
  assertProblem(check({ "notes/app.css": "a { background: url('gone.webp') }" }), /app\.css: gone\.webp is missing/)
  assert.deepEqual(withHome('<a href="/">x</a><a href="/blog">x</a><a href="/expense-tracker/">x</a>').problems, [])
})

test("checkAppPages rejects an anchor that the base address sends to the wrong page", () => {
  assertProblem(
    check({ "notes/privacy/index.html": `${head}<h2 id="data">Data</h2><a href="#data">Data</a>` }),
    /#data is missing/,
  )
})
