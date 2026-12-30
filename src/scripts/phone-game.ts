import {
  advance,
  BALL_RADIUS,
  createGame,
  launch,
  LIVES,
  movePaddle,
  PADDLE,
  SCREEN,
  type Brick,
  type Game,
} from "@/lib/brick-game"

interface Project {
  title: string
  color: string
  iconPath: string
}

type CardText = [title: string, text: string]

interface Texts extends Record<"found" | "ready" | "won" | "lost", CardText> {
  cleared: string
  lives: string
  start: string
  playAgain: string
}

const KEY_SPEED = 380
const MAX_FRAME_SECONDS = 0.032
const STEPS_PER_FRAME = 4
const FADE_SECONDS = 0.2
const MIN_PIXEL_RATIO = 2
const ICON_SCALE = 0.68
const ICON_CENTER = 12
const KEY_DIRECTIONS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

/** Runs the game until the returned function is called. */
export function startGame(screen: HTMLElement, ballColor: string, onEscape: () => void): () => void {
  const find = <T extends HTMLElement>(name: string) => screen.querySelector<T>(`[data-game-${name}]`)!
  const projects: Project[] = JSON.parse(screen.dataset.projects!)
  const texts: Texts = JSON.parse(screen.dataset.texts!)
  const canvas = find<HTMLCanvasElement>("canvas")
  const status = find("status")
  const goal = status.textContent!
  const listeners = new AbortController()
  const icons = projects.map((project) => new Path2D(project.iconPath))
  const pixelRatio = Math.max(MIN_PIXEL_RATIO, devicePixelRatio)
  const context = canvas.getContext("2d")!

  let game = createGame(projects.length)
  let fades = new Map<number, number>()
  let direction = 0
  let lastTime = performance.now()
  let frame = 0

  const showProgress = () => {
    const card = find("card")
    const lives = find("lives")
    card.hidden = game.phase === "playing"
    lives.ariaLabel = texts.lives.replace("{count}", String(game.lives)).replace("{total}", String(LIVES))
    ;[...lives.children].forEach((life, index) => life.classList.toggle("bg-white", index < game.lives))

    if (game.phase !== "playing") {
      const isNew = game.phase === "ready" && game.lives === LIVES
      const [title, text] = texts[isNew ? "found" : game.phase]
      const cleared = projects.filter((_, row) => isRowCleared(game, row)).length
      find("title").textContent = title
      find("text").textContent = text
        .replace("{count}", String(cleared))
        .replace("{total}", String(projects.length))
      find("start").textContent = game.phase === "ready" ? texts.start : texts.playAgain
    }
  }

  const play = () => {
    if (game.phase === "playing") {
      return
    }
    if (game.phase !== "ready") {
      game = movePaddle(createGame(projects.length), game.paddle)
      fades = new Map()
      status.textContent = goal
    }
    game = launch(game, Math.random)
    showProgress()
    canvas.focus({ preventScroll: true })
  }

  const update = (seconds: number) => {
    const before = game
    if (direction !== 0) {
      game = movePaddle(game, game.paddle + direction * KEY_SPEED * seconds)
    }
    for (let step = 0; step < STEPS_PER_FRAME; step++) {
      game = advance(game, seconds / STEPS_PER_FRAME)
    }

    const cleared = projects.find((_, row) => !isRowCleared(before, row) && isRowCleared(game, row))
    if (cleared) {
      status.textContent = texts.cleared.replace("{name}", cleared.title)
    }
    if (game.phase !== before.phase) {
      showProgress()
    }
  }

  const draw = (seconds: number) => {
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.clearRect(0, 0, SCREEN.width, SCREEN.height)
    game.bricks.forEach((brick, index) => {
      if (brick.isBroken) {
        fades.set(index, (fades.get(index) ?? 0) + seconds / FADE_SECONDS)
      }
      const fade = fades.get(index) ?? 0
      if (fade < 1) {
        drawBrick(context, brick, projects[brick.row].color, icons[brick.row], fade)
      }
    })
    fillShape(context, "#fff", () =>
      context.roundRect(game.paddle - PADDLE.width / 2, PADDLE.y, PADDLE.width, PADDLE.height, PADDLE.height / 2),
    )
    fillShape(context, ballColor, () => context.arc(game.ball.x, game.ball.y, BALL_RADIUS, 0, Math.PI * 2))
  }

  const tick = (time: number) => {
    const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, time - lastTime) / 1000)
    lastTime = time
    update(seconds)
    draw(seconds)
    frame = requestAnimationFrame(tick)
  }

  const followPointer = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    game = movePaddle(game, ((event.clientX - box.left) / box.width) * SCREEN.width)
  }

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onEscape()
    } else if (event.key in KEY_DIRECTIONS) {
      direction = KEY_DIRECTIONS[event.key]
    } else if (event.key === " " || event.key === "Enter") {
      play()
    } else {
      return
    }
    event.preventDefault()
  }

  const options = { signal: listeners.signal }
  canvas.addEventListener("pointermove", followPointer, options)
  canvas.addEventListener("pointerdown", (event) => (followPointer(event), play()), options)
  canvas.addEventListener("keydown", handleKey, options)
  canvas.addEventListener("keyup", (event) => event.key in KEY_DIRECTIONS && (direction = 0), options)
  canvas.addEventListener("blur", () => (direction = 0), options)
  find("start").addEventListener("click", play, options)

  canvas.width = SCREEN.width * pixelRatio
  canvas.height = SCREEN.height * pixelRatio
  showProgress()
  canvas.focus({ preventScroll: true })
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    listeners.abort()
    status.textContent = goal
  }
}

const isRowCleared = (game: Game, row: number) =>
  game.bricks.every((brick) => brick.row !== row || brick.isBroken)

function drawBrick(context: CanvasRenderingContext2D, brick: Brick, color: string, icon: Path2D, fade: number) {
  const { width, height } = brick
  const scale = 1 + fade * 0.35

  context.save()
  context.globalAlpha = 1 - fade
  context.translate(brick.x + width / 2, brick.y + height / 2)
  context.scale(scale, scale)
  fillShape(context, color, () => context.roundRect(-width / 2, -height / 2, width, height, 8))
  context.scale(ICON_SCALE, ICON_SCALE)
  context.translate(-ICON_CENTER, -ICON_CENTER)
  context.strokeStyle = "#fff"
  context.lineWidth = 1.8
  context.lineCap = "round"
  context.lineJoin = "round"
  context.stroke(icon)
  context.restore()
}

function fillShape(context: CanvasRenderingContext2D, color: string, trace: () => void) {
  context.fillStyle = color
  context.beginPath()
  trace()
  context.fill()
}
