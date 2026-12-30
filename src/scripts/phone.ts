import { getJakartaMinutes, getSkyStyle, jakartaTime } from "@/lib/sky"
import { setUpChat } from "@/scripts/phone-chat"

const CLOCK_REFRESH_MS = 10_000
const MAX_TILT_X = 12
const MAX_TILT_Y = 8

const phone = document.querySelector<HTMLElement>("[data-phone]")

if (phone) {
  // First, so that opening a project closes the chat before the project takes over the screen.
  setUpChat(phone)
  setUpApps(phone)
  setUpClock(phone)
  setUpTilt(phone)
}

function setUpApps(phone: HTMLElement) {
  const home = phone.querySelector<HTMLElement>("[data-phone-home]")!
  const icons = [...phone.querySelectorAll<HTMLButtonElement>("[data-open-app]")]
  const screens = [...phone.querySelectorAll<HTMLElement>("[data-app]")]
  let openIndex = -1

  const open = (index: number) => {
    openIndex = index
    home.inert = true
    screens.forEach((screen, position) => {
      delete screen.dataset.closing
      screen.hidden = position !== index
    })
    screens[index].querySelector<HTMLElement>("[data-close-app]")?.focus({ preventScroll: true })
  }

  const close = async (index: number) => {
    const screen = screens[index]
    screen.dataset.closing = ""
    await Promise.allSettled(screen.getAnimations().map((animation) => animation.finished))

    // Another tap may have opened an app while this one was closing.
    if (openIndex !== index || !("closing" in screen.dataset)) {
      return
    }
    openIndex = -1
    delete screen.dataset.closing
    screen.hidden = true
    home.inert = false
    icons[index].focus({ preventScroll: true })
  }

  icons.forEach((icon, index) => icon.addEventListener("click", () => open(index)))

  screens.forEach((screen, index) => {
    const languages = [...screen.querySelectorAll("[data-language]")]

    screen.addEventListener("click", (event) => {
      const target = event.target as HTMLElement
      if (target.closest("[data-close-app]")) {
        close(index)
      }

      const selected = target.closest("[data-language]")
      if (selected) {
        languages.forEach((language) => language.setAttribute("aria-pressed", String(language === selected)))
      }
    })
  })

  document.querySelector("[data-open-next]")?.addEventListener("click", () => {
    open((openIndex + 1) % screens.length)
    phone.scrollIntoView({ block: "nearest" })
  })
}

function setUpClock(phone: HTMLElement) {
  const clock = phone.querySelector("[data-clock]")!
  const home = phone.querySelector<HTMLElement>("[data-phone-home]")!
  const update = () => {
    const now = new Date()
    clock.textContent = jakartaTime.format(now)
    Object.entries(getSkyStyle(getJakartaMinutes(now))).forEach(([name, value]) => home.style.setProperty(name, value))
  }

  update()
  setInterval(update, CLOCK_REFRESH_MS)
}

function setUpTilt(phone: HTMLElement) {
  if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return
  }

  let frame = 0
  addEventListener(
    "pointermove",
    (event) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const x = event.clientX / innerWidth - 0.5
        const y = event.clientY / innerHeight - 0.5
        phone.style.transform = `rotateY(${x * MAX_TILT_X}deg) rotateX(${-y * MAX_TILT_Y}deg)`
      })
    },
    { passive: true },
  )
}
