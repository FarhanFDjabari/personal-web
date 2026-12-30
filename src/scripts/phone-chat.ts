const NOTE_DELAY_MS = 2500
const TYPING_MS = 900
const SEEN_KEY = "phone-message-seen"

export function setUpChat(phone: HTMLElement) {
  const home = phone.querySelector<HTMLElement>("[data-phone-home]")!
  const note = phone.querySelector<HTMLElement>("[data-note]")!
  const chat = phone.querySelector<HTMLElement>("[data-chat]")!
  const appIcons = [...phone.querySelectorAll<HTMLButtonElement>("[data-open-app]")]

  const open = () => {
    note.hidden = true
    chat.hidden = false
    home.inert = true
    chat.querySelector<HTMLElement>("[data-close-chat]")!.focus({ preventScroll: true })
  }

  const close = () => {
    chat.hidden = true
    home.inert = false
  }

  note.querySelector("[data-open-chat]")!.addEventListener("click", open)
  note.querySelector("[data-dismiss-note]")!.addEventListener("click", () => (note.hidden = true))
  chat.querySelector("[data-close-chat]")!.addEventListener("click", async () => {
    chat.dataset.closing = ""
    await Promise.allSettled(chat.getAnimations().map((animation) => animation.finished))
    delete chat.dataset.closing
    // A project may have been opened over the chat while it was closing.
    if (!chat.hidden) {
      close()
      phone.querySelector<HTMLElement>("[data-open-app]")?.focus({ preventScroll: true })
    }
  })
  chat.querySelectorAll("[data-chat-app]").forEach((button, index) =>
    button.addEventListener("click", () => {
      close()
      appIcons[index].click()
    }),
  )
  document.querySelector("[data-open-next]")?.addEventListener("click", () => {
    note.hidden = true
    close()
  })

  setUpQuestions(chat)
  showNoteOnce(phone, note)
}

function setUpQuestions(chat: HTMLElement) {
  const log = chat.querySelector<HTMLElement>("[data-chat-log]")!
  const typing = chat.querySelector<HTMLElement>("[data-chat-typing]")!
  const questions = [...chat.querySelectorAll<HTMLElement>("[data-chat-question]")]
  const answers = [...chat.querySelectorAll<HTMLElement>("[data-chat-answer]")]
  const buttons = [...chat.querySelectorAll<HTMLButtonElement>("[data-chat-ask]")]

  const show = (message: HTMLElement) => {
    message.hidden = false
    log.append(message)
    log.scrollTop = log.scrollHeight
  }

  buttons.forEach((button, index) =>
    button.addEventListener("click", () => {
      if (!typing.hidden) {
        return
      }
      button.hidden = true
      const next = buttons.find((other) => !other.hidden) ?? log
      next.focus({ preventScroll: true })
      show(questions[index])
      show(typing)

      setTimeout(() => {
        typing.hidden = true
        show(answers[index])
      }, TYPING_MS)
    }),
  )
}

/** Waits until the phone is on screen, so visitors on small screens see the message arrive. */
function showNoteOnce(phone: HTMLElement, note: HTMLElement) {
  if (sessionStorage.getItem(SEEN_KEY)) {
    return
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) {
        return
      }
      observer.disconnect()
      setTimeout(() => {
        const isHome = !phone.querySelector<HTMLElement>("[data-phone-home]")!.inert
        if (isHome) {
          note.hidden = false
          sessionStorage.setItem(SEEN_KEY, "true")
        }
      }, NOTE_DELAY_MS)
    },
    { threshold: 0.4 },
  )
  observer.observe(phone)
}
