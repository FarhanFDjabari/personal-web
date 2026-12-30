import { strict as assert } from "node:assert"
import { test } from "node:test"
import { advance, createGame, launch, LIVES, movePaddle, PADDLE, SCREEN, type Game } from "@/lib/brick-game"

const ROWS = 2
const STEP_SECONDS = 1 / 240
const straightUp = () => 0.5

function play(game: Game, isDone: (game: Game) => boolean, control: (game: Game) => Game = (current) => current): Game {
  let current = game
  for (let step = 0; step < 240 * 300 && !isDone(current); step++) {
    current = advance(control(current), STEP_SECONDS)
  }
  return current
}

test("createGame gives every project a full row and waits for the player", () => {
  const game = createGame(ROWS)

  assert.equal(game.phase, "ready")
  assert.equal(game.lives, LIVES)
  assert.equal(new Set(game.bricks.map((brick) => brick.row)).size, ROWS)
  assert.ok(game.bricks.every((brick) => brick.x > 0 && brick.x + brick.width < SCREEN.width))
})

test("movePaddle keeps the bar on the screen and carries a waiting ball", () => {
  const left = movePaddle(createGame(ROWS), -500)
  const right = movePaddle(createGame(ROWS), 5000)

  assert.ok(left.paddle - PADDLE.width / 2 >= 0)
  assert.ok(right.paddle + PADDLE.width / 2 <= SCREEN.width)
  assert.equal(right.ball.x, right.paddle)
})

test("the ball breaks a brick and bounces back", () => {
  const game = play(launch(createGame(ROWS), straightUp), (current) => current.bricks.some((brick) => brick.isBroken))

  assert.equal(game.bricks.filter((brick) => brick.isBroken).length, 1)
  assert.ok(game.ball.vy > 0)
})

test("missing the ball costs a life, and the last one ends the game", () => {
  const dodge = (game: Game) => movePaddle(game, game.ball.x < SCREEN.width / 2 ? SCREEN.width : 0)
  let game = createGame(ROWS)

  for (let missed = 1; missed <= LIVES; missed++) {
    game = play(launch(game, straightUp), (current) => current.phase !== "playing", dodge)
    assert.equal(game.lives, LIVES - missed)
  }
  assert.equal(game.phase, "lost")
})

test("the game is won once every brick is broken", () => {
  const spread = (game: Game) => movePaddle(game, game.ball.x + Math.sin(game.ball.x * 7 + game.bricks.length) * 25)
  const game = play(launch(createGame(ROWS), straightUp), (current) => current.phase === "won", (current) =>
    current.phase === "ready" ? launch(current, straightUp) : spread(current),
  )

  assert.equal(game.phase, "won")
  assert.ok(game.bricks.every((brick) => brick.isBroken))
})
