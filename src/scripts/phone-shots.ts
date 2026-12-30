export function setUpShots(phone: HTMLElement) {
  phone.querySelectorAll<HTMLElement>("[data-shots]").forEach((shots) => {
    setUpDetails(shots)
    if (shots.querySelector("[data-next-shot]")) {
      setUpGallery(shots)
    }
  })
}

function setUpDetails(shots: HTMLElement) {
  const sheet = shots.querySelector<HTMLElement>("[data-sheet]")!
  const toggle = sheet.querySelector("[data-toggle-details]")!

  toggle.addEventListener("click", () => {
    const isExpanded = sheet.toggleAttribute("data-expanded")
    toggle.setAttribute("aria-expanded", String(isExpanded))
  })
}

function setUpGallery(shots: HTMLElement) {
  const gallery = shots.querySelector<HTMLElement>("[data-gallery]")!
  const previous = shots.querySelector<HTMLButtonElement>("[data-previous-shot]")!
  const next = shots.querySelector<HTMLButtonElement>("[data-next-shot]")!
  const position = shots.querySelector<HTMLElement>("[data-shot-position]")!
  const dots = [...shots.querySelectorAll("[data-dot]")]
  let current = 0

  const show = (index: number) => {
    current = index
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("bg-white", dotIndex === index)
      dot.classList.toggle("bg-white/40", dotIndex !== index)
    })
    position.textContent = position.dataset
      .template!.replace("{index}", String(index + 1))
      .replace("{count}", String(dots.length))

    // A disabled button loses focus, so it moves to the other one.
    const isLast = index === dots.length - 1
    if (isLast && document.activeElement === next) {
      previous.disabled = false
      previous.focus({ preventScroll: true })
    } else if (index === 0 && document.activeElement === previous) {
      next.disabled = false
      next.focus({ preventScroll: true })
    }
    previous.disabled = index === 0
    next.disabled = isLast
  }

  const goTo = (index: number) => {
    const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    gallery.scrollTo({ left: index * gallery.clientWidth, behavior: isReduced ? "instant" : "smooth" })
  }

  previous.addEventListener("click", () => goTo(current - 1))
  next.addEventListener("click", () => goTo(current + 1))
  gallery.addEventListener("scroll", () => {
    const index = Math.round(gallery.scrollLeft / gallery.clientWidth)
    if (gallery.clientWidth > 0 && index !== current) {
      show(index)
    }
  })
}
