interface ImportResult {
  changed: boolean
  experienceCount: number
  educationCount: number
  skillCount: number
}

interface RefreshResult {
  projectCount: number | null
  postCount: number | null
}

const message = document.querySelector<HTMLElement>("[data-message]")!

handleForm("import", async (data) => {
  const result: ImportResult = await post("/api/admin/linkedin-import", { body: data })
  return [
    result.changed ? "Profile data updated." : "No changes detected.",
    `Imported ${result.experienceCount} experience entries, ${result.educationCount} education entries, and ${result.skillCount} skills.`,
  ]
})

handleForm("refresh", async (data) => {
  const result: RefreshResult = await post("/api/admin/refresh", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: data.get("password") }),
  })
  return [
    describe("GitHub", result.projectCount, "projects"),
    describe("Medium", result.postCount, "posts"),
  ]
})

function describe(source: string, count: number | null, items: string): string {
  return count === null
    ? `${source} could not be reached, so its last content stays on the site.`
    : `${source}: ${count} ${items} loaded and live.`
}

function handleForm(name: string, submit: (data: FormData) => Promise<string[]>) {
  const form = document.querySelector<HTMLFormElement>(`[data-form="${name}"]`)!
  const button = form.querySelector("button")!

  form.addEventListener("submit", async (event) => {
    event.preventDefault()
    button.disabled = true
    message.textContent = "Working..."

    try {
      message.textContent = (await submit(new FormData(form))).join("\n")
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : "Something went wrong."
    } finally {
      button.disabled = false
    }
  })
}

async function post<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { method: "POST", ...init })
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || "Request failed.")
  }
  return data
}
