export interface Brick {
  row: number
  x: number
  y: number
  width: number
  height: number
  isBroken: boolean
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
}

export interface Game {
  phase: "ready" | "playing" | "won" | "lost"
  lives: number
  paddle: number
  ball: Ball
  bricks: Brick[]
}

// Pixels on the phone's screen, and pixels per second.
export const SCREEN = { width: 286, height: 614 }
export const PADDLE = { width: 74, height: 13, y: 556, margin: 6 }
export const BALL_RADIUS = 9
export const LIVES = 3
const COLUMNS = 5
const BRICK = { width: 49, height: 25, gap: 5, left: 10.5, top: 96 }
const CEILING = 84
const START_SPEED = 330
const MAX_SPEED = 470
const SPEED_UP = 1.02
const MAX_LAUNCH_ANGLE = 0.45
const MAX_BOUNCE_ANGLE = 1.05

export function createGame(rows: number): Game {
  const paddle = SCREEN.width / 2
  return { phase: "ready", lives: LIVES, paddle, ball: getWaitingBall(paddle), bricks: createBricks(rows) }
}

export function launch(game: Game, random: () => number): Game {
  const angle = (random() * 2 - 1) * MAX_LAUNCH_ANGLE
  return { ...game, phase: "playing", ball: { ...game.ball, ...getVelocity(angle, START_SPEED) } }
}

export function movePaddle(game: Game, x: number): Game {
  const reach = PADDLE.width / 2 + PADDLE.margin
  const paddle = Math.min(SCREEN.width - reach, Math.max(reach, x))
  return { ...game, paddle, ball: game.phase === "ready" ? getWaitingBall(paddle) : game.ball }
}

export function advance(game: Game, seconds: number): Game {
  if (game.phase !== "playing") {
    return game
  }

  const ball = bounceOffPaddle(bounceOffWalls(moveBall(game.ball, seconds)), game.paddle)
  if (ball.y > SCREEN.height + BALL_RADIUS) {
    const lives = game.lives - 1
    return { ...game, lives, phase: lives === 0 ? "lost" : "ready", ball: getWaitingBall(game.paddle) }
  }

  const hit = game.bricks.find((brick) => !brick.isBroken && isTouching(ball, brick))
  if (!hit) {
    return { ...game, ball }
  }

  const bricks = game.bricks.map((brick) => (brick === hit ? { ...brick, isBroken: true } : brick))
  const isWon = bricks.every((brick) => brick.isBroken)
  return { ...game, bricks, ball: bounceOffBrick(ball, hit), phase: isWon ? "won" : "playing" }
}

const createBricks = (rows: number): Brick[] =>
  Array.from({ length: rows * COLUMNS }, (_, index) => {
    const row = Math.floor(index / COLUMNS)
    return {
      row,
      x: BRICK.left + (index % COLUMNS) * (BRICK.width + BRICK.gap),
      y: BRICK.top + row * (BRICK.height + BRICK.gap),
      width: BRICK.width,
      height: BRICK.height,
      isBroken: false,
    }
  })

const getWaitingBall = (paddle: number): Ball => ({ x: paddle, y: PADDLE.y - BALL_RADIUS - 1, vx: 0, vy: 0 })

/** An angle of zero is straight up. */
const getVelocity = (angle: number, speed: number) => ({ vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed })

const moveBall = (ball: Ball, seconds: number): Ball => ({
  ...ball,
  x: ball.x + ball.vx * seconds,
  y: ball.y + ball.vy * seconds,
})

function bounceOffWalls(ball: Ball): Ball {
  const x = Math.min(SCREEN.width - BALL_RADIUS, Math.max(BALL_RADIUS, ball.x))
  const y = Math.max(CEILING + BALL_RADIUS, ball.y)
  return {
    x,
    y,
    vx: x === ball.x ? ball.vx : Math.abs(ball.vx) * Math.sign(x - ball.x),
    vy: y === ball.y ? ball.vy : Math.abs(ball.vy),
  }
}

/** The further from the middle of the bar, the flatter the ball leaves. */
function bounceOffPaddle(ball: Ball, paddle: number): Ball {
  const offset = (ball.x - paddle) / (PADDLE.width / 2 + BALL_RADIUS)
  const isOnPaddle = ball.y + BALL_RADIUS >= PADDLE.y && ball.y < PADDLE.y + PADDLE.height
  if (ball.vy <= 0 || Math.abs(offset) > 1 || !isOnPaddle) {
    return ball
  }

  const speed = Math.min(MAX_SPEED, Math.hypot(ball.vx, ball.vy) * SPEED_UP)
  return { x: ball.x, y: PADDLE.y - BALL_RADIUS, ...getVelocity(offset * MAX_BOUNCE_ANGLE, speed) }
}

function isTouching(ball: Ball, brick: Brick): boolean {
  const nearestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width))
  const nearestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height))
  return Math.hypot(ball.x - nearestX, ball.y - nearestY) < BALL_RADIUS
}

function bounceOffBrick(ball: Ball, brick: Brick): Ball {
  const fromCenterX = ball.x - (brick.x + brick.width / 2)
  const fromCenterY = ball.y - (brick.y + brick.height / 2)
  const isSideHit = brick.width / 2 - Math.abs(fromCenterX) < brick.height / 2 - Math.abs(fromCenterY)

  return isSideHit
    ? { ...ball, vx: Math.abs(ball.vx) * Math.sign(fromCenterX) }
    : { ...ball, vy: Math.abs(ball.vy) * Math.sign(fromCenterY) }
}
