import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { createInterface } from "node:readline/promises"
import { readZipEntries } from "@/lib/services/linkedin-export-importer"
import { checkAppPages, SHARED_FOLDER, type AppPages, type SiteFiles } from "./app-pages-zip"

const ROOT = join(import.meta.dirname, "..")
const BASE = "origin/main"

const git = (...args: string[]) => execFileSync("git", args, { cwd: ROOT, encoding: "utf-8" }).trim()
const show = (command: string, ...args: string[]) => execFileSync(command, args, { cwd: ROOT, stdio: "inherit" })
const lines = (text: string) => text.split("\n").filter(Boolean)

function readSiteFiles(): SiteFiles {
  const list = (folder: string) =>
    lines(git("ls-tree", "-r", "--name-only", BASE, `${folder}/`)).map((path) => path.slice(folder.length + 1))
  return {
    publicFiles: new Set(list("public")),
    routes: new Set(list("src/pages").map((path) => path.split("/")[0].replace(/\.(astro|ts)$/, ""))),
  }
}

function findFreeBranch(name: string): string {
  const heads = lines(git("ls-remote", "--heads", "origin")).map((line) => line.split("refs/heads/")[1])
  const taken = new Set([...heads, ...lines(git("branch", "--format=%(refname:short)"))])
  const isFree = (branch: string) => !taken.has(branch)
  if (isFree(name)) return name

  let number = 2
  while (!isFree(`${name}-${number}`)) number++
  return `${name}-${number}`
}

function writePages({ app, files }: AppPages) {
  rmSync(join(ROOT, "public", app), { recursive: true, force: true })
  for (const file of files) {
    const path = join(ROOT, "public", file.name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, file.data)
  }
}

async function confirm(question: string): Promise<boolean> {
  if (!process.stdin.isTTY) return false
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await prompt.question(`${question} [y/N] `)
  prompt.close()
  return /^y(es)?$/i.test(answer.trim())
}

async function main() {
  const [zipPath] = process.argv.slice(2)
  if (!zipPath) throw new Error("Usage: pnpm add-app-pages <zip>")

  const entries = readZipEntries(readFileSync(zipPath))
  if (git("status", "--porcelain", "--untracked-files=no") || git("status", "--porcelain", "--", "public")) {
    throw new Error("Commit or stash your changes first.")
  }

  git("fetch", "--quiet", "origin", "main")
  const site = readSiteFiles()
  const pages = checkAppPages(entries, site)
  if (pages.problems.length > 0) {
    throw new Error(`Nothing was changed. Fix these in the ZIP first:\n- ${pages.problems.join("\n- ")}`)
  }

  const { app } = pages
  const isUpdate = site.publicFiles.has(`${app}/index.html`)
  const startBranch = git("branch", "--show-current") || git("rev-parse", "HEAD")
  const branch = findFreeBranch(`${isUpdate ? "update" : "add"}-${app}-pages`)
  git("switch", "--quiet", "--no-track", "-c", branch, BASE)
  writePages(pages)
  git("add", "--all", "--", "public")

  const changed = lines(git("diff", "--cached", "--name-status"))
  if (changed.length === 0) {
    git("switch", "--quiet", startBranch)
    git("branch", "--quiet", "-D", branch)
    console.log(`The pages in the ZIP are the same as on ${BASE}. Nothing to do.`)
    return
  }

  const title = app
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ")
  git("commit", "--quiet", "-m", `feat: ${isUpdate ? "update" : "add"} the ${title} pages`)

  show("git", "--no-pager", "show", "--stat", "--format=%h %s")
  if (isUpdate) show("git", "--no-pager", "show", "--format=", "--", "*.html", "*.css", "*.svg")
  if (changed.some((line) => line.startsWith("M") && line.includes(`public/${SHARED_FOLDER}/`))) {
    console.log(`\nWarning: this changes files in ${SHARED_FOLDER}/, which the pages of every app use.`)
  }

  console.log(`\nCommitted to ${branch}. It goes live at /${app}/ and /${app}/privacy/ once merged into main.`)
  if (!(await confirm("Push it and open a pull request?"))) {
    console.log(`Not pushed. To push it later: git push -u origin ${branch}`)
    return
  }
  show("git", "push", "--quiet", "-u", "origin", branch)
  show("gh", "pr", "create", "--base", "main", "--head", branch, "--fill")
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
