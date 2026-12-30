import { strict as assert } from "node:assert"
import { test } from "node:test"
import { findProjectIcon } from "@/lib/project-icons"

const createProject = (overrides: Partial<Parameters<typeof findProjectIcon>[0]> = {}) => ({
  title: "Sample",
  description: "",
  topics: [],
  languages: {},
  ...overrides,
})
const iconForTopic = (...topics: string[]) => findProjectIcon(createProject({ topics }))

test("findProjectIcon gives different subjects different icons", () => {
  const topics = ["bluetooth-le", "personal-finance", "ecommerce", "restaurants", "covid19", "music", "weather", "game"]

  assert.equal(new Set(topics.map((topic) => iconForTopic(topic))).size, topics.length)
})

test("findProjectIcon prefers what a project is about over how it is built", () => {
  const topics = ["android", "expense-tracker", "gemini", "generative-ui", "jetpack-compose", "kotlin", "material-design"]

  assert.equal(iconForTopic(...topics), iconForTopic("personal-finance"))
})

test("findProjectIcon prefers a topic over the title and description", () => {
  const icon = findProjectIcon(
    createProject({ title: "Camera", description: "A chat app", topics: ["flutter", "weather"] }),
  )

  assert.equal(icon, iconForTopic("weather"))
})

test("findProjectIcon reads the words of a camel case title", () => {
  assert.equal(findProjectIcon(createProject({ title: "MyMusicApp" })), iconForTopic("music"))
})

test("findProjectIcon does not match part of an unrelated word", () => {
  const plain = findProjectIcon(createProject())

  assert.equal(findProjectIcon(createProject({ description: "Keeps email maintained and mapped" })), iconForTopic("email"))
  assert.equal(findProjectIcon(createProject({ description: "Maintained by a gamut of people" })), plain)
})

test("findProjectIcon falls back to the platform, then to a general code icon", () => {
  const phone = findProjectIcon(createProject({ title: "Publico", languages: { "C++": 10, Dart: 90 } }))
  const browser = findProjectIcon(createProject({ languages: { TypeScript: 100 } }))
  const computer = iconForTopic("macos", "swiftui")
  const code = findProjectIcon(createProject({ languages: { Rust: 100 } }))

  assert.equal(phone, iconForTopic("android"))
  assert.equal(new Set([phone, browser, computer, code]).size, 4)
  assert.equal(findProjectIcon(createProject()), code)
})
