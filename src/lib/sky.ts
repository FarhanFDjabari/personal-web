type Rgb = [red: number, green: number, blue: number]

interface SkyColors {
  top: Rgb
  bottom: Rgb
  far: Rgb
  mid: Rgb
  near: Rgb
  sun: Rgb
}

const MINUTES_PER_HOUR = 60
const HOURS_PER_DAY = 24
const SUNRISE_HOUR = 5.5
const SUNSET_HOUR = 18.25

// How far down the sky the small location text sits.
const LOCATION_DEPTH = 0.34
const LIGHT_TEXT: Rgb = [255, 255, 255]
const DARK_TEXT: Rgb = [1, 5, 24]

const MOON: Rgb = [246, 241, 214]

const NIGHT: SkyColors = {
  top: [7, 12, 43],
  bottom: [42, 58, 140],
  far: [36, 52, 138],
  mid: [24, 36, 104],
  near: [11, 18, 64],
  sun: [255, 117, 82],
}
const DAWN: SkyColors = {
  top: [111, 127, 214],
  bottom: [255, 194, 166],
  far: [82, 98, 207],
  mid: [47, 63, 174],
  near: [20, 31, 107],
  sun: [255, 117, 82],
}
const DAY: SkyColors = {
  top: [168, 204, 255],
  bottom: [234, 244, 255],
  far: [92, 128, 255],
  mid: [33, 72, 224],
  near: [20, 37, 138],
  sun: [255, 178, 31],
}
const LATE_AFTERNOON: SkyColors = {
  top: [147, 168, 245],
  bottom: [255, 197, 138],
  far: [106, 111, 232],
  mid: [58, 67, 196],
  near: [23, 35, 125],
  sun: [255, 117, 82],
}
const DUSK: SkyColors = {
  top: [58, 58, 156],
  bottom: [240, 127, 99],
  far: [74, 72, 184],
  mid: [43, 48, 150],
  near: [17, 27, 98],
  sun: [255, 95, 69],
}

// Colors at an hour of the day. The hours between are blended.
const TIMELINE: Array<{ hour: number; colors: SkyColors }> = [
  { hour: 0, colors: NIGHT },
  { hour: 4.5, colors: NIGHT },
  { hour: 5.6, colors: DAWN },
  { hour: 7, colors: DAY },
  { hour: 15.5, colors: DAY },
  { hour: 17.4, colors: LATE_AFTERNOON },
  { hour: 18.1, colors: DUSK },
  { hour: 19.4, colors: NIGHT },
  { hour: HOURS_PER_DAY, colors: NIGHT },
]

export const jakartaTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
})

export function getJakartaMinutes(date: Date): number {
  const [hours, minutes] = jakartaTime.format(date).split(":").map(Number)
  return hours * MINUTES_PER_HOUR + minutes
}

/** CSS variables that draw the phone's wallpaper at a minute of the day. */
export function getSkyStyle(minutes: number) {
  const hour = minutes / MINUTES_PER_HOUR
  const colors = getColors(hour)
  const nightHours = HOURS_PER_DAY - SUNSET_HOUR + SUNRISE_HOUR
  const isDay = hour >= SUNRISE_HOUR && hour <= SUNSET_HOUR
  const sun = getPosition((hour - SUNRISE_HOUR) / (SUNSET_HOUR - SUNRISE_HOUR))
  const moon = getPosition(((hour + HOURS_PER_DAY - SUNSET_HOUR) % HOURS_PER_DAY) / nightHours)

  return {
    "--phone-sky-top": toCss(colors.top),
    "--phone-sky-bottom": toCss(colors.bottom),
    "--phone-far": toCss(colors.far),
    "--phone-mid": toCss(colors.mid),
    "--phone-near": toCss(colors.near),
    "--phone-sun-color": toCss(colors.sun),
    "--phone-sun": sun,
    "--phone-moon": moon,
    // Whichever of the two is up.
    "--phone-orb": isDay ? sun : moon,
    "--phone-orb-color": toCss(isDay ? colors.sun : MOON),
    "--phone-stars": String(getStarOpacity(hour)),
    "--phone-clock": toCss(getTextColor(blend(colors.top, colors.bottom, LOCATION_DEPTH))),
  }
}

function getColors(hour: number): SkyColors {
  const nextIndex = TIMELINE.findIndex((entry) => entry.hour > hour)
  const from = TIMELINE[nextIndex - 1]
  const to = TIMELINE[nextIndex]
  const progress = (hour - from.hour) / (to.hour - from.hour)
  const at = (key: keyof SkyColors) => blend(from.colors[key], to.colors[key], progress)

  return { top: at("top"), bottom: at("bottom"), far: at("far"), mid: at("mid"), near: at("near"), sun: at("sun") }
}

/** Moves from the left hill, up over the sky and down behind the right one. */
function getPosition(progress: number): string {
  if (progress < 0 || progress > 1) {
    return "translate(143px, 700px)"
  }
  const height = 1 - Math.abs(progress * 2 - 1) ** 3
  return `translate(${(46 + progress * 194).toFixed(1)}px, ${(322 - height * 112).toFixed(1)}px)`
}

function getStarOpacity(hour: number): number {
  const opacity = hour < HOURS_PER_DAY / 2 ? (5.4 - hour) / 0.9 : hour - 18.4
  return Number(Math.min(1, Math.max(0, opacity)).toFixed(2))
}

const getTextColor = (sky: Rgb): Rgb =>
  getContrast(sky, LIGHT_TEXT) > getContrast(sky, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT

function getContrast(first: Rgb, second: Rgb): number {
  const [darker, lighter] = [getLuminance(first), getLuminance(second)].toSorted((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}

function getLuminance(color: Rgb): number {
  const [red, green, blue] = color
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const blend = (from: Rgb, to: Rgb, progress: number) =>
  from.map((value, index) => value + (to[index] - value) * progress) as Rgb

const toCss = (color: Rgb) => `rgb(${color.map(Math.round).join(" ")})`
