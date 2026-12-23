import type { Locale } from "@/lib/i18n"

const en = {
  "nav.label": "Main",
  "nav.about": "About",
  "nav.experience": "Experience",
  "nav.projects": "Projects",
  "nav.blog": "Blog",
  "nav.contact": "Contact",
  "nav.menu": "Menu",
  "nav.skip": "Skip to content",
  "header.theme": "Switch theme",

  "hero.role": "Mobile Developer",
  "hero.tagline": "Crafting clean, efficient, and user-centric mobile experiences with Kotlin and Flutter.",
  "hero.openProject": "Open a project",
  "hero.resume": "Download resume",

  "phone.back": "Back to home screen",
  "phone.builtWith": "Built with",
  "phone.other": "Other",

  "project.github": "View on GitHub",
  "project.live": "Live demo",
  "project.star": "star",
  "project.stars": "stars",

  "about.title": "About me",
  "about.skills": "Skills",
  "about.education": "Education",
  "about.updated": "Updated",

  "experience.title": "Experience",
  "experience.present": "Present",
  "experience.viewAll": "View full experience",
  "experience.empty": "Upload a LinkedIn data export to show your experience here.",

  "projects.title": "Projects",
  "projects.subtitle": "The repositories I currently have pinned on GitHub.",
  "projects.empty": "My projects are on GitHub.",

  "blog.title": "Writing",
  "blog.pageTitle": "Mobile Development Articles",
  "blog.subtitle": "Notes and tutorials on mobile development, published on Medium.",
  "blog.minRead": "min read",
  "blog.viewAll": "View all articles",
  "blog.medium": "Follow me on Medium",
  "blog.empty": "My articles are on Medium.",

  "contact.title": "Get in touch",
  "contact.subtitle": "Feel free to get in touch for collaborations, opportunities, or just to say hello.",
} as const

export type TranslationKey = keyof typeof en

const id: Record<TranslationKey, string> = {
  "nav.label": "Utama",
  "nav.about": "Tentang",
  "nav.experience": "Pengalaman",
  "nav.projects": "Proyek",
  "nav.blog": "Blog",
  "nav.contact": "Kontak",
  "nav.menu": "Menu",
  "nav.skip": "Lewati ke konten",
  "header.theme": "Ganti tema",

  "hero.role": "Mobile Developer",
  "hero.tagline":
    "Membangun pengalaman mobile yang bersih, efisien, dan berpusat pada pengguna dengan Kotlin dan Flutter.",
  "hero.openProject": "Buka proyek",
  "hero.resume": "Unduh resume",

  "phone.back": "Kembali ke layar utama",
  "phone.builtWith": "Dibuat dengan",
  "phone.other": "Lainnya",

  "project.github": "Lihat di GitHub",
  "project.live": "Demo langsung",
  "project.star": "bintang",
  "project.stars": "bintang",

  "about.title": "Tentang saya",
  "about.skills": "Keahlian",
  "about.education": "Pendidikan",
  "about.updated": "Diperbarui",

  "experience.title": "Pengalaman",
  "experience.present": "Sekarang",
  "experience.viewAll": "Lihat semua pengalaman",
  "experience.empty": "Unggah ekspor data LinkedIn untuk menampilkan pengalaman di sini.",

  "projects.title": "Proyek",
  "projects.subtitle": "Repositori yang saat ini saya sematkan di GitHub.",
  "projects.empty": "Proyek saya ada di GitHub.",

  "blog.title": "Tulisan",
  "blog.pageTitle": "Artikel Pengembangan Mobile",
  "blog.subtitle": "Catatan dan tutorial tentang pengembangan mobile, terbit di Medium.",
  "blog.minRead": "menit baca",
  "blog.viewAll": "Lihat semua artikel",
  "blog.medium": "Ikuti saya di Medium",
  "blog.empty": "Artikel saya ada di Medium.",

  "contact.title": "Mari terhubung",
  "contact.subtitle": "Hubungi saya untuk kolaborasi, peluang, atau sekadar menyapa.",
}

export const translations: Record<Locale, Record<TranslationKey, string>> = { en, id }
