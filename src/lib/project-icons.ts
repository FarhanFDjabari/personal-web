import type { PinnedRepo } from "@/lib/services/github-repositories"

interface ProjectIcon {
  keywords: RegExp
  path: string
}

// The first match wins, so what a project is about comes before how it is built.
const SUBJECT_ICONS: ProjectIcon[] = [
  { keywords: /bluetooth|\bble\b/, path: "M7 7.5l10 9-5 4.5V3l5 4.5-10 9" },
  { keywords: /\bremote\b|\btv\b/, path: "M8 3h8v18H8zM12 7v.01M11 11h2M11 14h2" },
  {
    keywords: /expense|financ|budget|money|wallet|bank|payment|invoice/,
    path: "M18 7V4H5.5a2.5 2.5 0 0 0 0 5H20v11H5.5A2.5 2.5 0 0 1 3 17.5V6.5M16 14.5v.01",
  },
  {
    keywords: /\bshop|e-?commerce|\bonline[ _-]store|fashion|marketplace/,
    path: "M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4",
  },
  {
    keywords: /restaurant|\bfoods?\b|recipe|cooking/,
    path: "M5 3v5a3 3 0 0 0 6 0V3M8 3v18M18 21V3c-2.5 1.5-4 4.5-4 8v3h4",
  },
  {
    keywords: /health|medical|fitness|workout|covid|counsell?ing/,
    path: "M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 6-9 11.5-9 11.5z",
  },
  { keywords: /weather|forecast/, path: "M7 19a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 19z" },
  {
    keywords: /\bgames?\b|gaming|puzzle|\bchess\b/,
    path: "M7 7h10a5 5 0 0 1 5 5c0 3-1 6-3 6s-2.5-3-4-3H9c-1.5 0-2 3-4 3s-3-3-3-6a5 5 0 0 1 5-5zM8 9.5v3M6.5 11h3M16 11v.01",
  },
  {
    keywords: /\bmusic|\baudio|podcast|\bsongs?\b|instrumental/,
    path: "M9 18V5l11-2v13M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  },
  { keywords: /\bvideos?\b|\bmovies?\b|netflix|\banime\b/, path: "M3 5h18v14H3zM10 9v6l5-3z" },
  {
    keywords: /camera|photo/,
    path: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM8.5 13.2a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0",
  },
  {
    keywords: /password|\bsecret|encrypt|authenticat/,
    path: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  },
  {
    keywords: /security|privacy|anti-theft/,
    path: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  },
  {
    keywords: /accessibility|\ba11y\b/,
    path: "M10.5 4a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M5 8.5l7 1.5 7-1.5M12 10v5M8 21l4-6 4 6",
  },
  {
    keywords: /\bmaps?\b|\bgps\b|geolocation|\btravel/,
    path: "M12 21.5S5 15.5 5 10a7 7 0 0 1 14 0c0 5.5-7 11.5-7 11.5zM9.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0",
  },
  {
    keywords: /\bai\b|gemini|machine-learning|\bllms?\b|generative|chatbot/,
    path: "M10 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4M19 17v4M17 19h4",
  },
  {
    keywords: /education|e-?learning|\bcourses?\b|\bquiz|\bschool|\bstudents?\b/,
    path: "M12 5l10 5-10 5L2 10zM6 12.5V17c3 2.5 9 2.5 12 0v-4.5M22 10v6",
  },
  { keywords: /calendar|schedul|\bbooking/, path: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2" },
  { keywords: /\btimers?\b|\balarms?\b|pomodoro|\breminders?\b/, path: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3.5 2" },
  { keywords: /\bquotes?\b/, path: "M10 7H4v6h6zM10 13c0 3-2 4.5-5 5M20 7h-6v6h6zM20 13c0 3-2 4.5-5 5" },
  { keywords: /\bnews\b|\brss\b|\bblog/, path: "M4 5h13v15H6a2 2 0 0 1-2-2zM17 10h3v8a2 2 0 0 1-3 2M7.5 9h6M7.5 13h6M7.5 16h3" },
  { keywords: /to-?do\b|\btasks?\b|organi[sz]e|productivity|\bhabits?\b/, path: "M4 12.5l5 5L20 6.5" },
  { keywords: /\bcli\b|terminal|command-line/, path: "M4 5h16v14H4zM8 10l2.5 2.5L8 15M13 15h3" },
  { keywords: /messag|\bchat|whatsapp|twitter|\bsms\b|\bemail/, path: "M4 5h16v11h-9l-4 4v-4H4zM8 10.5h8" },
  {
    keywords: /calculator/,
    path: "M5 3h14v18H5zM8.5 7h7M9 12v.01M12 12v.01M15 12v.01M9 16.5v.01M12 16.5v.01M15 16.5v.01",
  },
  { keywords: /analytics|dashboard|statistic|\bcharts?\b/, path: "M4 20h16M7 16v-4M12 16V5M17 16V9" },
  { keywords: /\biot\b|smart-home|arduino|raspberry|\bsensors?\b/, path: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" },
  {
    keywords: /website|landing|portfolio/,
    path: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18",
  },
  {
    keywords: /document|markdown|\bnotes?\b|\bpdf\b|\bbooks?\b|catalog|pokedex/,
    path: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h6",
  },
  { keywords: /design-system|\bui-kit\b|animation/, path: "M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" },
  { keywords: /\bapi\b|graphql|backend|\bserver\b|database/, path: "M4 4h16v7H4zM4 13h16v7H4zM8 7.5v.01M8 16.5v.01M12 7.5h4M12 16.5h4" },
  { keywords: /\bsdk\b|\blibrary\b|framework|\bplugin\b/, path: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" },
]

const PLATFORM_ICONS: ProjectIcon[] = [
  { keywords: /macos|windows|linux|desktop/, path: "M3 4h18v12H3zM12 16v4M8 20h8" },
  { keywords: /android|\bios\b|flutter|kotlin|swift|\bjava\b|\bdart\b/, path: "M7 2.5h10v19H7zM11 18.5h2" },
  { keywords: /\bweb|react|typescript|javascript|html|\bphp\b|\bvue\b/, path: "M3 5h18v14H3zM3 9.5h18M6 7.3v.01M9 7.3v.01" },
]

const CODE_ICON = "M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"

/** Topics go first, so a topic on GitHub can always decide the icon. */
export function findProjectIcon({
  title,
  description,
  topics,
  languages,
}: Pick<PinnedRepo, "title" | "description" | "topics" | "languages">): string {
  const topicText = topics.join(" ")
  const titleWords = title.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ")
  const [mainLanguage = ""] = Object.entries(languages).toSorted(([, a], [, b]) => b - a)[0] ?? []

  return (
    findPath(SUBJECT_ICONS, topicText) ??
    findPath(SUBJECT_ICONS, titleWords) ??
    findPath(SUBJECT_ICONS, description) ??
    findPath(PLATFORM_ICONS, topicText) ??
    findPath(PLATFORM_ICONS, mainLanguage) ??
    CODE_ICON
  )
}

const findPath = (icons: ProjectIcon[], text: string) =>
  icons.find((icon) => icon.keywords.test(text.toLowerCase()))?.path
