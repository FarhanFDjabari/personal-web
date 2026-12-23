import { strict as assert } from "node:assert"
import { test } from "node:test"
import { formatPeriod, getHeadlineRole, parseSummaryBlocks, sortExperience } from "@/lib/profile-format"

test("parseSummaryBlocks maps bullet-only inline LinkedIn descriptions to list items", () => {
  const blocks = parseSummaryBlocks(
    "• Maintained and enhanced production e-commerce applications by resolving defects, implementing new features, and improving existing functionality • Introduced AI-assisted development workflows for debugging, code analysis, and implementation, reducing development time by approximately 40% and accelerating feature delivery.",
  )

  assert.deepEqual(blocks, [
    {
      type: "list",
      items: [
        "Maintained and enhanced production e-commerce applications by resolving defects, implementing new features, and improving existing functionality",
        "Introduced AI-assisted development workflows for debugging, code analysis, and implementation, reducing development time by approximately 40% and accelerating feature delivery.",
      ],
    },
  ])
})

test("parseSummaryBlocks keeps intro paragraph separate from inline bullet list", () => {
  const blocks = parseSummaryBlocks(
    "At Mitra Informatika, I worked on building and maintaining mobile applications for clients in various sector. My role involved a mix of native Android and cross-platform development, with a strong focus on performance, stability, and reusable UI.  • Improved overall app stability by addressing Android lifecycle issues and resolving a recurring crash problem affecting end users. • Implemented reusable UI components with Jetpack Compose and Flutter, helping the team speed up future app development.",
  )

  assert.deepEqual(blocks, [
    {
      type: "paragraph",
      text: "At Mitra Informatika, I worked on building and maintaining mobile applications for clients in various sector. My role involved a mix of native Android and cross-platform development, with a strong focus on performance, stability, and reusable UI.",
    },
    {
      type: "list",
      items: [
        "Improved overall app stability by addressing Android lifecycle issues and resolving a recurring crash problem affecting end users.",
        "Implemented reusable UI components with Jetpack Compose and Flutter, helping the team speed up future app development.",
      ],
    },
  ])
})

test("formatPeriod translates dates and the current role", () => {
  assert.equal(formatPeriod("en", "Sep 2025", null), "Sep 2025 – Present")
  assert.equal(formatPeriod("id", "2023-08", null), "Agu 2023 – Sekarang")
  assert.equal(formatPeriod("en"), "")
})

test("sortExperience lists current roles first, then the most recently ended", () => {
  const roles = [
    { company: "Old", role: "Dev", startDate: "Feb 2022", endDate: "Jul 2022" },
    { company: "Now", role: "Dev", startDate: "Sep 2025", endDate: null },
    { company: "Recent", role: "Dev", startDate: "Nov 2025", endDate: "May 2026" },
  ]

  assert.deepEqual(sortExperience(roles).map((role) => role.company), ["Now", "Recent", "Old"])
})

test("getHeadlineRole uses the part of the headline before the first separator", () => {
  assert.equal(getHeadlineRole("Mobile Engineer | Kotlin | Flutter"), "Mobile Engineer")
  assert.equal(getHeadlineRole("Mobile Engineer"), "Mobile Engineer")
})
