/** Fits the text of a character token as the printed ones set it: the name on an arc along the foot, the ability on straight lines above the art. Pure, so tokens can also be rendered to static HTML. Units: a 200x200 box. */

/** Advance widths of printable ASCII in 1/100 em, measured once from the fonts. */
const table = (widths: string): number[] => widths.split(' ').map(Number)
/** Dumbledor draws lower case as capitals. */
const DUMBLEDOR = table('40 31 32 50 62 83 62 14 33 33 34 56 24 51 23 62 71 38 64 62 67 63 59 63 61 61 28 28 56 56 56 54 88 68 60 79 81 58 54 81 78 36 39 71 60 98 79 85 55 87 62 60 65 77 72 111 76 66 81 33 28 33 47 50 33 68 60 79 81 58 54 81 78 36 39 71 60 98 79 85 55 87 62 60 65 77 72 111 76 66 81 48 20 48 54')
/** Trade Gothic; its bold is as wide. */
const TRADE = table('30 33 33 61 61 89 67 22 33 33 50 60 30 33 30 28 61 61 61 61 61 61 61 61 61 61 30 30 60 60 60 44 80 61 67 61 67 61 56 67 72 33 44 67 56 83 72 67 61 67 67 61 56 72 56 83 56 56 56 33 28 33 60 50 28 50 56 50 56 50 33 50 56 28 28 50 28 83 56 50 56 56 33 44 33 56 44 67 44 44 44 33 22 33 60')
export type TokenFont = 'name' | 'ability'
export const TOKEN_FONTS: Record<TokenFont, string> = { name: "'Dumbledor', 'Forum', Georgia, serif", ability: "'Trade Gothic', 'Instrument Sans', 'Segoe UI', sans-serif" }

/** Width in em. Accents are ignored; characters outside the fonts count as wide. */
export const textWidth = (text: string, font: TokenFont): number => {
  const widths = font === 'name' ? DUMBLEDOR : TRADE
  let sum = 0
  for (const ch of text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) {
    const code = ch === '\u00a0' ? 32 : ch.codePointAt(0)!
    if (code === 0x2018 || code === 0x2019) sum += font === 'name' ? 33 : 28
    else sum += widths[code - 32] ?? (code > 0x2e80 ? 100 : 70)
  }
  return sum / 100
}

/** The name's baseline, its letter spacing in em, and the longest arc it may take. */
export const NAME_RADIUS = 86
export const NAME_SPACING = 0.05
export const NAME_ARC = NAME_RADIUS * ((158 * Math.PI) / 180)
const NAME_MAX = 20

const nameWidth = (name: string): number => textWidth(name, 'name') + name.length * NAME_SPACING
/** A name beside the setup flower stops short of it. */
const NARROW = 118 / 158
/** Dumbledor draws the typewriter apostrophe as an opening quote with a gap after it; the closing one sits tight, as in print. */
export const lettered = (name: string): string => name.replace(/['‘]/g, '’')
/** The name as a token carries it. */
export const tokenName = (name: string): string => lettered(name.trim().toUpperCase())
/** Font size at which the name fits its arc. Short names keep one size, as in print, and take less of the arc. */
export const nameSize = (name: string, narrow = false): number => Math.min(NAME_MAX, (NAME_ARC * (narrow ? NARROW : 1)) / Math.max(nameWidth(name), 0.01))
/** Degrees from the foot of the token to either end of the name. */
export const nameReach = (name: string, narrow = false): number => ((nameWidth(name) * nameSize(name, narrow)) / NAME_RADIUS) * (90 / Math.PI)

export interface AbilityLayout { size: number; lines: { text: string; y: number }[]; /** Where the text ends and the art may begin. */ bottom: number }
/** The text stays inside this circle, and starts below the leaves at the top. */
const TEXT_RADIUS = 86.5
const TEXT_TOP = 26
const CAP = 0.72
const room = (y: number): number => 2 * Math.sqrt(Math.max(0, TEXT_RADIUS ** 2 - (100 - y) ** 2))

/** `squeeze` narrows every line by the same share, which evens out their lengths. */
const wrap = (words: string[], size: number, squeeze = 1): AbilityLayout['lines'] | null => {
  const lines: AbilityLayout['lines'] = []
  let line = ''
  let top = TEXT_TOP
  const fits = (text: string): boolean => textWidth(text, 'ability') * size <= room(top + size * 0.2) * squeeze
  for (const word of words) {
    const longer = line ? `${line} ${word}` : word
    if (fits(longer)) { line = longer; continue }
    if (!line) return null
    lines.push({ text: line, y: top + size * CAP })
    top += size * 1.16
    line = word
    if (!fits(word)) return null
  }
  if (line) lines.push({ text: line, y: top + size * CAP })
  return lines
}

/** Wraps the ability to the circle, at the largest size that leaves room for the art. */
export const layoutAbility = (ability: string): AbilityLayout | null => {
  // Short [setup text] stays on one line.
  const glued = ability.trim().replace(/\[[^\]]{1,24}\]/g, (setup) => setup.replace(/\s+/g, '\u00a0'))
  const words = glued.split(/[^\S\u00a0]+/).filter(Boolean).map((w) => (w.length > 26 ? `${w.slice(0, 25)}…` : w))
  if (!words.length) return null
  const done = (size: number, lines: AbilityLayout['lines']): AbilityLayout => ({ size, lines, bottom: lines[lines.length - 1].y + size * 0.3 })
  for (let size = 10.9; size >= 5.6; size -= 0.2) {
    const lines = wrap(words, size)
    if (!lines || lines[lines.length - 1].y > 82) continue
    // No lonely last word: the narrowest setting that needs no more lines.
    let [even, low, high] = [lines, 0.5, 1]
    for (let i = 0; i < 6; i++) {
      const tried = wrap(words, size, (low + high) / 2)
      if (tried?.length === lines.length) { even = tried; high = (low + high) / 2 } else low = (low + high) / 2
    }
    return done(size, even)
  }
  // Far over the limit: show what fits.
  const lines = wrap(words, 5.6)?.filter((l) => l.y <= 86)
  return lines?.length ? done(5.6, lines) : null
}
