const root = document.documentElement

document.querySelector<HTMLAnchorElement>("[data-locale-link]")?.addEventListener("click", (event) => {
  localStorage.setItem("locale", (event.currentTarget as HTMLAnchorElement).hreflang)
})

document.querySelector<HTMLButtonElement>("[data-theme-toggle]")?.addEventListener("click", (event) => {
  const applyTheme = () => {
    const isDark = root.classList.toggle("dark")
    localStorage.setItem("theme", isDark ? "dark" : "light")
  }

  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme()
    return
  }

  const button = (event.currentTarget as HTMLElement).getBoundingClientRect()
  root.style.setProperty("--reveal-x", `${button.left + button.width / 2}px`)
  root.style.setProperty("--reveal-y", `${button.top + button.height / 2}px`)
  root.dataset.themeSwitch = ""
  document.startViewTransition(applyTheme).finished.finally(() => delete root.dataset.themeSwitch)
})

const menu = document.querySelector<HTMLDetailsElement>("[data-menu]")

menu?.addEventListener("click", (event) => {
  if ((event.target as HTMLElement).closest("a")) {
    menu.open = false
  }
})

menu?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false
    menu.querySelector("summary")?.focus()
  }
})
