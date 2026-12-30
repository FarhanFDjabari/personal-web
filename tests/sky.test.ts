import { strict as assert } from "node:assert"
import { test } from "node:test"
import { getJakartaMinutes, getSkyStyle } from "@/lib/sky"

const HORIZON_GONE = "700px"
const at = (hour: number, minute = 0) => getSkyStyle(hour * 60 + minute)

test("getJakartaMinutes converts any time to minutes since midnight in Jakarta", () => {
  assert.equal(getJakartaMinutes(new Date("2026-01-01T00:00:00Z")), 7 * 60)
  assert.equal(getJakartaMinutes(new Date("2026-01-01T17:05:00Z")), 5)
})

test("getSkyStyle shows the sun by day and the moon and stars by night", () => {
  const noon = at(12)
  const midnight = at(0)

  assert.ok(!noon["--phone-sun"].includes(HORIZON_GONE))
  assert.ok(noon["--phone-moon"].includes(HORIZON_GONE))
  assert.equal(noon["--phone-stars"], "0")
  assert.ok(midnight["--phone-sun"].includes(HORIZON_GONE))
  assert.ok(!midnight["--phone-moon"].includes(HORIZON_GONE))
  assert.equal(midnight["--phone-stars"], "1")
})

test("getSkyStyle points the game button at whichever of the sun and moon is up", () => {
  assert.equal(at(12)["--phone-orb"], at(12)["--phone-sun"])
  assert.equal(at(0)["--phone-orb"], at(0)["--phone-moon"])
  assert.notEqual(at(12)["--phone-orb-color"], at(0)["--phone-orb-color"])
})

test("getSkyStyle continues without a jump across midnight", () => {
  const before = at(23, 59)
  const after = at(0)

  assert.equal(before["--phone-sky-top"], after["--phone-sky-top"])
  assert.ok(Math.abs(getX(before["--phone-moon"]) - getX(after["--phone-moon"])) < 1)
})

test("getSkyStyle keeps the clock and location readable at every minute", () => {
  for (let minutes = 0; minutes < 24 * 60; minutes++) {
    const style = getSkyStyle(minutes)
    const text = getLuminance(parseColor(style["--phone-clock"]))
    const top = parseColor(style["--phone-sky-top"])
    const bottom = parseColor(style["--phone-sky-bottom"])
    const getContrast = (depth: number) => {
      const sky = getLuminance(top.map((value, index) => value + (bottom[index] - value) * depth))
      return (Math.max(sky, text) + 0.05) / (Math.min(sky, text) + 0.05)
    }

    // The 62px clock needs 3:1 and the 15px location below it needs 4.5:1.
    assert.ok(getContrast(0.14) >= 3, `clock at minute ${minutes}: ${getContrast(0.14)}`)
    assert.ok(getContrast(0.28) >= 3, `clock at minute ${minutes}: ${getContrast(0.28)}`)
    assert.ok(getContrast(0.34) >= 4.5, `location at minute ${minutes}: ${getContrast(0.34)}`)
  }
})

const getX = (translate: string) => Number(translate.match(/[\d.]+/)![0])
const parseColor = (color: string) => color.match(/[\d.]+/g)!.map(Number)
const getLuminance = (color: number[]) => {
  const [red, green, blue] = color
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
