import type { APIRoute } from "astro"
import { isAdminPassword } from "@/lib/admin-auth"
import logger from "@/lib/logger"
import { rebuildCachedPages } from "@/lib/services/page-cache"
import { refreshProjectsAndPosts } from "@/lib/services/site-content"

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
  const expectedPassword = process.env.LINKEDIN_IMPORT_PASSWORD
  if (!expectedPassword) {
    return Response.json({ error: "LINKEDIN_IMPORT_PASSWORD is not configured." }, { status: 503 })
  }

  const body = await request.json().catch(() => null)
  if (!isAdminPassword(body?.password, expectedPassword)) {
    return Response.json({ error: "Invalid password." }, { status: 401 })
  }

  const result = await refreshProjectsAndPosts()

  try {
    await rebuildCachedPages()
  } catch (error) {
    logger.error("Page rebuild failed", error)
    return Response.json({ error: "Content loaded, but the pages could not be updated. Try again." }, { status: 502 })
  }

  return Response.json(result)
}
