import { existsSync } from "node:fs"
import { defineConfig, fontProviders } from "astro/config"
import vercel from "@astrojs/vercel"
import { getRevalidateToken } from "./src/lib/admin-auth"
import { SITE_URL } from "./src/lib/constants"

const PAGE_REFRESH_SECONDS = 60 * 60

// Vercel provides these variables itself. Locally they come from .env.local.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local")
}

export default defineConfig({
  site: SITE_URL,
  server: { port: 3000 },
  trailingSlash: "ignore",
  // Pages are small enough that a separate stylesheet request costs more than inlining it.
  build: { inlineStylesheets: "always" },
  adapter: vercel({
    isr: {
      expiration: PAGE_REFRESH_SECONDS,
      bypassToken: getRevalidateToken(),
      exclude: [/^\/api\/.+/],
    },
  }),
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Roboto Flex",
      cssVariable: "--font-roboto-flex",
      weights: ["400 900"],
      styles: ["normal"],
      subsets: ["latin"],
    },
  ],
})
