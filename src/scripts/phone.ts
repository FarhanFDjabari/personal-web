import { getJakartaMinutes, getSkyStyle, jakartaTime } from "@/lib/sky"
import { setUpChat } from "@/scripts/phone-chat"
import { setUpShots } from "@/scripts/phone-shots"

const CLOCK_REFRESH_MS = 10_000
const MAX_TILT_X = 12
const MAX_TILT_Y = 8

const phone = document.querySelector<HTMLElement>("[data-phone]")

if (phone) {
  // First, so that opening a project closes the chat or game before the project takes over the screen.
  setUpChat(phone)
  setUpGame(phone)
  setUpApps(phone)
  setUpShots(phone)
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

/** The sun, or the moon at night, opens a hidden game. Its code only loads then. */
function setUpGame(phone: HTMLElement) {
  const opener = phone.querySelector<HTMLButtonElement>("[data-open-game]")
  if (!opener) {
    return
  }

  const home = phone.querySelector<HTMLElement>("[data-phone-home]")!
  const screen = phone.querySelector<HTMLElement>("[data-game]")!
  let stop: (() => void) | null = null

  const close = () => {
    if (!stop) {
      return
    }
    stop()
    stop = null
    screen.hidden = true
    home.inert = false
    opener.focus({ preventScroll: true })
  }

  opener.addEventListener("click", async () => {
    const { startGame } = await import("@/scripts/phone-game")
    // Another tap may have opened something while the code was loading.
    if (home.inert) {
      return
    }
    home.inert = true
    screen.hidden = false
    phone.style.transform = ""
    stop = startGame(screen, getComputedStyle(home).getPropertyValue("--phone-orb-color"), close)
  })
  screen.querySelector("[data-close-game]")!.addEventListener("click", close)
  document.querySelector("[data-open-next]")?.addEventListener("click", close)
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
        // The game needs a phone that stays still under the pointer.
        if (phone.querySelector("[data-game]:not([hidden])")) {
          phone.style.transform = ""
          return
        }
        const x = event.clientX / innerWidth - 0.5
        const y = event.clientY / innerHeight - 0.5
        phone.style.transform = `rotateY(${x * MAX_TILT_X}deg) rotateX(${-y * MAX_TILT_Y}deg)`
      })
    },
    { passive: true },
  )
}
