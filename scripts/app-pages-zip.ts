import type { ZipEntry } from "@/lib/services/linkedin-export-importer"

export const SHARED_FOLDER = "app-pages"

const ORIGIN = "https://site.invalid"
const APP_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/
const SAFE_PATH = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/
const MACOS_FILE = /(^|\/)(__MACOSX|\.DS_Store)(\/|$)/
const FILE_TYPE = /\.(html|css|svg|webp|png|jpe?g|ico|ttf|woff2?|txt)$/
const FORBIDDEN_TAGS = new Set(["script", "iframe", "frame", "object", "embed", "form"])
const LOADING_ATTRIBUTES = new Set(["src", "srcset", "poster", "background", "ping"])
const HREF_ATTRIBUTES = new Set(["href", "xlink:href"])
const UNLOADED_LINK = /\b(canonical|alternate)\b/i

export interface SiteFiles {
  /** Paths below public/. */
  publicFiles: ReadonlySet<string>
  /** First part of the address of each page of the site, such as "blog". */
  routes: ReadonlySet<string>
}

export interface AppPages {
  app: string
  files: ZipEntry[]
  problems: string[]
}

interface Tag {
  name: string
  attributes: [name: string, value: string][]
}

interface Reference {
  url: string
  isLoaded: boolean
}

/** Finds mistakes in pages you made yourself. It does not make files from a stranger safe to publish. */
export function checkAppPages(entries: ZipEntry[], site: SiteFiles): AppPages {
  const files = entries.filter((entry) => !MACOS_FILE.test(entry.name))
  const unsafe = files.filter((file) => !SAFE_PATH.test(file.name))
  if (unsafe.length > 0) {
    return { app: "", files, problems: unsafe.map((file) => `${file.name}: unsafe path`) }
  }

  const folders = [...new Set(files.map((file) => (file.name.includes("/") ? file.name.split("/")[0] : file.name)))]
  const appFolders = folders.filter((folder) => folder !== SHARED_FOLDER)
  const app = appFolders[0]
  if (appFolders.length !== 1 || !APP_NAME.test(app)) {
    const found = appFolders.join(", ") || "none"
    return {
      app: "",
      files,
      problems: [`The ZIP needs exactly one app folder in lowercase, such as my-app/. Found: ${found}`],
    }
  }

  const pages = [`${app}/index.html`, `${app}/privacy/index.html`]
  const contents = new Map(files.map((file) => [file.name, file.data.toString("utf-8")]))
  const known = new Set([...[...site.publicFiles].filter((path) => !path.startsWith(`${app}/`)), ...contents.keys()])

  return {
    app,
    files,
    problems: [
      ...(site.routes.has(app) ? [`/${app}/ is already a page of the site`] : []),
      ...pages.filter((page) => !contents.has(page)).map((page) => `${page} is missing`),
      ...files.flatMap((file) =>
        checkFile(file.name, app, contents, known, site.routes).map((problem) => `${file.name}: ${problem}`),
      ),
    ],
  }
}

function checkFile(
  path: string,
  app: string,
  contents: ReadonlyMap<string, string>,
  known: ReadonlySet<string>,
  routes: ReadonlySet<string>,
): string[] {
  if (!FILE_TYPE.test(path)) return ["this file type is not allowed"]

  const content = contents.get(path) ?? ""
  if (path.endsWith(".css")) {
    return checkReferences(cssReferences(content), `/${path}`, contents, known, routes)
  }
  if (!/\.(html|svg)$/.test(path)) return []

  const isPage = path.endsWith(".html")
  const markup = content.replace(/<!--[\s\S]*?-->/g, "")
  const tags = parseTags(markup)
  const styles = [...markup.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].flatMap((match) => cssReferences(match[1]))

  return [
    ...(isPage && !startsWithBase(tags, app) ? [`needs one <base href="/${app}/"> before the first link`] : []),
    ...tags.flatMap(findActiveContent),
    ...checkReferences(
      [...tags.flatMap(tagReferences), ...styles],
      isPage ? `/${app}/` : `/${path}`,
      contents,
      known,
      routes,
    ),
  ]
}

function parseTags(markup: string): Tag[] {
  return [...markup.matchAll(/<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)].map(([, name, attributes]) => ({
    name: name.toLowerCase(),
    attributes: [
      ...attributes.matchAll(/([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g),
    ].map(([, key, double, single, bare]): [string, string] => [
      key.toLowerCase(),
      (double ?? single ?? bare ?? "").replaceAll("&amp;", "&").trim(),
    ]),
  }))
}

function startsWithBase(tags: Tag[], app: string): boolean {
  const hasAddress = (tag: Tag) => tag.attributes.some(([name]) => name === "href" || name === "src")
  const first = tags.find(hasAddress)
  return (
    first?.name === "base" &&
    first.attributes.some(([name, value]) => name === "href" && value === `/${app}/`) &&
    tags.filter((tag) => tag.name === "base").length === 1
  )
}

function findActiveContent({ name, attributes }: Tag): string[] {
  const refreshes = attributes.some(([key, value]) => key === "http-equiv" && value.toLowerCase() === "refresh")
  return [
    ...(FORBIDDEN_TAGS.has(name) ? [`<${name}> is not allowed`] : []),
    ...(name === "meta" && refreshes ? ["automatic refresh is not allowed"] : []),
    ...attributes.filter(([key]) => /^on[a-z]+$/.test(key)).map(([key]) => `${key} is not allowed`),
    ...attributes.filter(([, value]) => /^javascript:/i.test(value)).map(() => "javascript: links are not allowed"),
  ]
}

function tagReferences({ name, attributes }: Tag): Reference[] {
  if (name === "base") return []

  const rel = attributes.find(([key]) => key === "rel")?.[1] ?? ""
  const isPlainLink = name === "a" || name === "area" || (name === "link" && UNLOADED_LINK.test(rel))

  return attributes.flatMap(([key, value]): Reference[] => {
    if (key === "srcset") {
      return value.split(",").map((candidate) => ({ url: candidate.trim().split(/\s+/)[0], isLoaded: true }))
    }
    if (key === "style") return cssReferences(value)
    if (LOADING_ATTRIBUTES.has(key)) return [{ url: value, isLoaded: true }]
    return HREF_ATTRIBUTES.has(key) ? [{ url: value, isLoaded: !isPlainLink }] : []
  })
}

function cssReferences(css: string): Reference[] {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const urls = [...code.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*?))\s*\)/gi)]
  const imports = [...code.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)]
  return [...urls, ...imports].map((match) => ({ url: match[1] ?? match[2] ?? match[3] ?? "", isLoaded: true }))
}

function checkReferences(
  references: Reference[],
  base: string,
  contents: ReadonlyMap<string, string>,
  known: ReadonlySet<string>,
  routes: ReadonlySet<string>,
): string[] {
  return references.flatMap(({ url, isLoaded }) => {
    if (/^(data|javascript):/i.test(url)) return []
    if (!URL.canParse(url, ORIGIN + base)) return [`${url} is not a valid address`]

    const target = new URL(url, ORIGIN + base)
    if (target.origin !== ORIGIN) return isLoaded ? [`loads ${url} from another site`] : []

    const path = target.pathname.slice(1)
    const file = [path, `${path.replace(/\/$/, "")}/index.html`].find((candidate) => known.has(candidate))
    if (!file) return routes.has(path.split("/")[0] || "index") ? [] : [`${url} is missing`]

    const id = target.hash.slice(1)
    const page = file.endsWith(".html") ? contents.get(file) : undefined
    const isAnchorMissing =
      id && page !== undefined && !parseTags(page).some((tag) => tag.attributes.some(([k, v]) => k === "id" && v === id))
    return isAnchorMissing ? [`${url} is missing in ${file}`] : []
  })
}
