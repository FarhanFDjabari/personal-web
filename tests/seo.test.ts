import { strict as assert } from "node:assert"
import { test } from "node:test"
import type { PersonalProfile } from "@/lib/model/profile"
import { getHomeStructuredData, toJsonLd } from "@/lib/seo"
import { GET as getRobots } from "@/pages/robots.txt"
import { GET as getSitemap } from "@/pages/sitemap.xml"

const profile: PersonalProfile = {
  about: "About",
  experience: [
    { company: "Old Company", role: "Developer", startDate: "Jan 2020", endDate: "Jan 2022" },
    { company: "New Company", role: "Engineer", startDate: "Feb 2022", endDate: null },
  ],
  education: [{ school: "University" }],
  skills: ["Kotlin"],
  updatedAt: "2026-06-01T00:00:00.000Z",
  source: "linkedin-export",
}

test("getHomeStructuredData describes the person from the profile", () => {
  const [, page] = getHomeStructuredData("id", profile, "Engineer")["@graph"]

  assert.equal(page.url, "https://www.djabari-dev.my.id/id")
  assert.equal(page.mainEntity?.jobTitle, "Engineer")
  assert.deepEqual(page.mainEntity?.worksFor, { "@type": "Organization", name: "New Company" })
  assert.deepEqual(page.mainEntity?.knowsAbout, ["Kotlin"])
})

test("getHomeStructuredData leaves out the employer when no role is current", () => {
  const [, page] = getHomeStructuredData("en", { ...profile, experience: [] }, "Engineer")["@graph"]

  assert.ok(!toJsonLd(page).includes("worksFor"))
})

test("toJsonLd keeps profile text from closing the script tag", () => {
  const json = toJsonLd({ name: "</script><script>alert(1)</script>" })

  assert.ok(!json.includes("<"))
  assert.equal(JSON.parse(json).name, "</script><script>alert(1)</script>")
})

test("sitemap lists every page in both languages with its alternates", async () => {
  const xml = await getSitemap().text()

  const urls = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1])
  assert.deepEqual(urls, [
    "https://www.djabari-dev.my.id/",
    "https://www.djabari-dev.my.id/blog",
    "https://www.djabari-dev.my.id/id",
    "https://www.djabari-dev.my.id/id/blog",
  ])
  assert.equal(xml.match(/hreflang="id"/g)?.length, urls.length)
})

test("robots.txt allows crawling and points to the sitemap", async () => {
  const text = await getRobots().text()

  assert.match(text, /^User-agent: \*\nAllow: \/$/m)
  assert.match(text, /^Sitemap: https:\/\/www\.djabari-dev\.my\.id\/sitemap\.xml$/m)
})
