/** Fits curved text on a character token. Pure, so tokens can also be rendered to static HTML. Units: a 200x200 box. */

/** Advance widths of printable ASCII in 1/100 em, measured once from the bundled fonts. */
const table = (widths: string): number[] => widths.split(' ').map(Number)
const FORUM = table('26 25 26 50 49 77 77 15 22 22 32 47 12 30 20 33 53 33 43 43 42 44 49 44 50 49 20 20 47 47 47 41 88 59 49 62 62 49 46 66 62 24 27 57 47 78 63 76 45 77 54 49 47 58 59 81 51 53 47 17 33 17 40 42 22 46 51 44 51 49 28 50 53 25 21 46 23 77 53 52 52 51 34 41 29 52 47 67 47 47 43 26 16 26 56')
const JOST = table('30 32 49 63 60 82 71 29 32 32 59 64 31 22 31 55 63 47 60 58 63 60 61 56 58 61 31 36 64 62 64 59 77 69 60 69 70 57 52 79 74 28 28 62 48 84 78 80 58 82 60 58 50 66 69 102 61 60 58 33 53 33 51 51 38 50 59 48 59 54 31 59 54 27 26 50 25 80 55 56 59 59 37 42 27 55 48 71 47 47 49 35 31 35 58')
export type TokenFont = 'name' | 'ability'

/** Width in em. Accents are ignored; characters outside the fonts count as wide. */
export const textWidth = (text: string, font: TokenFont): number => {
  const widths = font === 'name' ? FORUM : JOST
  let sum = 0
  for (const ch of text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) {
    const code = ch === '\u00a0' ? 32 : ch.codePointAt(0)!
    if (code === 0x2018 || code === 0x2019) sum += 15
    else sum += widths[code - 32] ?? (code > 0x2e80 ? 100 : 65)
  }
  return sum / 100
}

export const NAME_RADIUS = 87
const NAME_SWEEP = (150 * Math.PI) / 180
export const NAME_ARC = NAME_RADIUS * NAME_SWEEP
const NAME_MAX = 27

/** Font size at which the name fits its arc, including letter spacing of 0.02 em. */
export const nameSize = (name: string): number => {
  const width = textWidth(name, 'name') + name.length * 0.02
  return Math.min(NAME_MAX, width > 0 ? NAME_ARC / width : NAME_MAX)
}

export interface AbilityLayout { size: number; lines: { text: string; radius: number }[]; /** Radius left free inside the text. */ inner: number }
const TOP_RADIUS = 86
const TOP_SWEEP = (166 * Math.PI) / 180

const wrap = (words: string[], size: number, leading: number): AbilityLayout['lines'] | null => {
  const lines: AbilityLayout['lines'] = []
  let line = ''
  let radius = TOP_RADIUS
  for (const word of words) {
    const longer = line ? `${line} ${word}` : word
    if (textWidth(longer, 'ability') * size <= radius * TOP_SWEEP) { line = longer; continue }
    if (!line) return null
    lines.push({ text: line, radius })
    radius -= leading
    line = word
    if (textWidth(word, 'ability') * size > radius * TOP_SWEEP) return null
  }
  if (line) lines.push({ text: line, radius })
  return lines
}

/** Wraps the ability on concentric arcs, at the largest size that leaves room for the art. */
export const layoutAbility = (ability: string): AbilityLayout | null => {
  // Short [setup text] stays on one line.
  const glued = ability.trim().replace(/\[[^\]]{1,24}\]/g, (setup) => setup.replace(/\s+/g, '\u00a0'))
  const words = glued.split(/[^\S\u00a0]+/).filter(Boolean).map((w) => (w.length > 26 ? `${w.slice(0, 25)}…` : w))
  if (!words.length) return null
  for (let size = 10.5; size >= 5; size -= 0.25) {
    const leading = size * 1.12
    const lines = wrap(words, size, leading)
    const limit = size > 9 ? 2 : size > 7.5 ? 3 : size > 6 ? 4 : 5
    if (lines && lines.length <= limit) {
      return { size, lines, inner: lines[lines.length - 1].radius - size * 0.3 }
    }
  }
  // Far over the limit: show what fits.
  const lines = wrap(words, 5, 5.6)?.slice(0, 5)
  return lines?.length ? { size: 5, lines, inner: lines[lines.length - 1].radius - 1.5 } : null
}
