# Personal Portfolio Website

A modern, responsive personal portfolio website built with Astro, featuring dynamic content integration with GitHub and Medium APIs, internationalization support, and a beautiful dark/light theme toggle.

## 🚀 Features

- **Interactive Phone**: Pinned GitHub repositories appear as apps on a phone in the hero, each generated from the repository's own data. Its wallpaper follows the time in Jakarta, from sunrise to a starry night. A message invites visitors to a chat with ready-made answers, and the sun or moon hides a small game
- **Dynamic Content**: Automatically fetches and displays GitHub repositories, Medium blog posts, and imported profile data
- **Private LinkedIn Import**: Upload a LinkedIn data export ZIP from a password-protected admin page
- **Internationalization**: English at `/` and Indonesian at `/id`, both cached as ready-made HTML
- **Theme Support**: Dark/light mode toggle with system preference detection
- **Responsive**: Fully responsive design that works on all devices
- **Performance**: Cached HTML pages with about 3 KB of JavaScript that refresh their GitHub and Medium content every hour
- **Animations**: CSS and browser-native motion that respects reduced-motion settings

## 🛠️ Tech Stack

- **Framework**: Astro 7 on Vercel, with Incremental Static Regeneration
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **API Integration**: GitHub API, Medium API
- **Package Manager**: pnpm

## 📁 Project Structure

```plaintext
├── src/
│   ├── pages/             # English pages, Indonesian pages in id/, admin page and API routes
│   ├── layouts/           # HTML document, metadata and theme setup
│   ├── components/        # Page sections, header and phone
│   ├── scripts/           # Browser code for the phone, header and admin page
│   ├── styles/            # Theme colors and motion
│   └── lib/
│       ├── project-apps.ts    # Turns repositories into apps (color, icon, languages)
│       ├── project-icons.ts   # Picks an icon from topics, title, description or platform
│       ├── services/          # GitHub, Medium and profile data, stored content, page rebuilds
│       ├── model/             # Type definitions
│       ├── sky.ts             # Wallpaper colors, sun, moon and stars for a time of day
│       └── translations.ts    # Interface text in both languages
├── data/                  # Profile used when no imported profile is stored
├── tests/
└── public/
```

## Private LinkedIn Import

The admin import page is available at `/admin/linkedin-import`. Upload the ZIP file from LinkedIn's account data export and the app will parse profile summary, experience, education, and skills.

For Vercel, configure these environment variables:

- `LINKEDIN_IMPORT_PASSWORD` - password required by the private upload page. Use a long random value, and redeploy after changing it.
- `BLOB_READ_WRITE_TOKEN` - Vercel Blob read/write token for the connected Blob store.
- `PROFILE_DATA_URL` - optional raw JSON URL if profile data should be read from a different source.

On Vercel, uploaded data is persisted as `profile/profile.json` in Vercel Blob. Local development falls back to writing `data/profile.json` directly when `BLOB_READ_WRITE_TOKEN` is not set.

## Content Updates

Pinned repositories and Medium posts refresh every hour. To load them immediately, use **Refresh now** on `/admin/linkedin-import`. If GitHub or Medium is unavailable, the site keeps showing the last content it loaded.

Each project's phone icon comes from its GitHub topics, then its title and description, then its platform. To change one, add a topic such as `finance`, `music` or `weather` to the repository. The full list is in `src/lib/project-icons.ts`.

Opening a project on the phone shows the first six upright PNG, JPG or WebP images in its `README.md`. Images must be on GitHub, at least 300 pixels wide and under 2 MB. A project without any shows its languages instead.

Set `GITHUB_TOKEN` to raise GitHub's rate limit and enable the fallback source for pinned repositories.

## App Pages

The home page and privacy policy of an app are plain HTML and CSS files in `public/<app>/`, so the site's analytics never reach them. Add or update them from a ZIP file:

```bash
pnpm add-app-pages ~/Downloads/my-app-pages.zip
```

The ZIP contains one folder named after the address, such as `my-app/` for `/my-app/`, and optionally `app-pages/` with the styles and fonts that all apps share. The app folder needs `index.html` and `privacy/index.html`, both with `<base href="/my-app/">`.

The command rejects scripts, forms, files from other sites and broken links. It then commits the pages to a new branch from `main`, shows the changes and asks before it pushes and opens a pull request. Opening the pull request needs the [GitHub CLI](https://cli.github.com).

The app folder is replaced as a whole. Files in `app-pages/` are only added or overwritten.

## 🚀 Getting Started

### Prerequisites

- Node.js 22.23.4 or later (`nvm use` selects the version in `.nvmrc`)
- pnpm

### Installation

1. Clone the repository:

```bash
git clone https://github.com/FarhanFDjabari/personal-web.git
cd personal-web
```

2. Install dependencies:

```bash
pnpm install
```

3. Start the development server:

```bash
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm check` - Check types
- `pnpm test` - Run unit tests
- `pnpm add-app-pages <zip>` - Add or update the pages of an app
- `pnpm audit:a11y` - Check accessibility of the running site

## 🎨 Theme Customization

The project uses a sophisticated theming system with:

- CSS custom properties for colors
- Dark/light mode support
- System preference detection
- Smooth theme transitions

## 📱 Responsive Design

Built with mobile-first approach:

- Responsive grid layouts
- Adaptive navigation
- Touch-friendly interactions
- Optimized performance on all devices

## 🔍 SEO & Performance

- Complete HTML from the server, readable without JavaScript
- Titles, descriptions and language alternates for each page
- `/sitemap.xml`, `/robots.txt` and structured data built from the imported profile
- Performance monitoring ready

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

Built with ❤️ using Astro and TypeScript
