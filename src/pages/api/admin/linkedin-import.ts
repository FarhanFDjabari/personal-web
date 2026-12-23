import type { APIRoute } from "astro"
import { isAdminPassword } from "@/lib/admin-auth"
import { parseLinkedInExport } from "@/lib/services/linkedin-export-importer"
import { rebuildCachedPages } from "@/lib/services/page-cache"
import { saveProfile } from "@/lib/services/profile-store"
import { publishProfile } from "@/lib/services/site-content"

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
  const expectedPassword = process.env.LINKEDIN_IMPORT_PASSWORD

  if (!expectedPassword) {
    return Response.json({ error: "LINKEDIN_IMPORT_PASSWORD is not configured." }, { status: 503 })
  }

  const formData = await request.formData().catch(() => null)
  const password = formData?.get("password")
  const archive = formData?.get("archive")

  if (!isAdminPassword(password, expectedPassword)) {
    return Response.json({ error: "Invalid password." }, { status: 401 })
  }

  if (!(archive instanceof File)) {
    return Response.json({ error: "LinkedIn export ZIP is required." }, { status: 400 })
  }

  if (!archive.name.toLowerCase().endsWith(".zip")) {
    return Response.json({ error: "Upload the LinkedIn export as a .zip file." }, { status: 400 })
  }

  const buffer = Buffer.from(await archive.arrayBuffer())
  const profile = parseLinkedInExport(buffer)
  let result: Awaited<ReturnType<typeof saveProfile>>

  try {
    result = await saveProfile(profile)
    // Runs even without changes, so importing again finishes an update that failed halfway.
    await publishProfile(profile)
    await rebuildCachedPages()
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to persist profile data." },
      { status: 500 },
    )
  }

  return Response.json({
    changed: result.changed,
    hash: result.hash,
    experienceCount: profile.experience.length,
    educationCount: profile.education.length,
    skillCount: profile.skills.length,
    updatedAt: profile.updatedAt,
  })
}
