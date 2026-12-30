import { strict as assert } from "node:assert"
import { test } from "node:test"
import type { PersonalProfile } from "@/lib/model/profile"
import { getPhoneReplies } from "@/lib/phone-replies"

const profile: PersonalProfile = {
  about: "About",
  experience: [
    { company: "Old Company", role: "Developer", startDate: "Jan 2020", endDate: "Jan 2022" },
    { company: "New Company", role: "Engineer", startDate: "Feb 2022", endDate: null },
  ],
  education: [],
  skills: [],
  updatedAt: "2026-06-01T00:00:00.000Z",
  source: "linkedin-export",
}

test("getPhoneReplies names the role and current company from the profile", () => {
  assert.match(getPhoneReplies("en", profile, "Engineer", true)[0].answer, /Engineer at New Company\./)
  assert.match(getPhoneReplies("id", profile, "Engineer", true)[0].answer, /Engineer di New Company\./)
})

test("getPhoneReplies names only the role when no job is current", () => {
  const [reply] = getPhoneReplies("en", { ...profile, experience: profile.experience.slice(0, 1) }, "Engineer", true)

  assert.match(reply.answer, /Engineer\./)
  assert.ok(!reply.answer.includes("Company"))
})

test("getPhoneReplies leaves out the project question when there are no projects", () => {
  const withApps = getPhoneReplies("en", profile, "Engineer", true)
  const withoutApps = getPhoneReplies("en", profile, "Engineer", false)

  assert.equal(withApps.filter((reply) => reply.showsApps).length, 1)
  assert.equal(withoutApps.length, withApps.length - 1)
  assert.ok(withoutApps.every((reply) => !reply.showsApps))
})
