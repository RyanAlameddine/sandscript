/**
 * Text measurement without a browser: advance widths of the bundled fonts, in hundredths of an em. Pagination must give
 * the same answer in the preview, in print, in picture export and in unit tests, so nothing is measured in the DOM.
 */
const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~’‘“”–—…é"
const WIDTHS = {
  body: [20, 27, 38, 72, 61, 79, 76, 23, 41, 41, 41, 53, 26, 51, 26, 44, 67, 39, 55, 57, 60, 57, 60, 53, 58, 61, 26, 26, 53, 53, 53, 57, 85, 73, 64, 74, 75, 64, 60, 77, 74, 25, 46, 69, 59, 91, 74, 79, 66, 79, 66, 61, 65, 71, 73, 109, 69, 68, 62, 41, 44, 41, 53, 43, 35, 53, 61, 53, 61, 56, 35, 61, 60, 24, 24, 54, 24, 92, 60, 58, 61, 61, 38, 47, 38, 59, 52, 77, 55, 52, 50, 41, 24, 41, 53, 26, 26, 41, 41, 59, 89, 66, 56],
  bold: [19, 30, 47, 73, 65, 79, 77, 26, 45, 45, 44, 55, 28, 49, 28, 45, 68, 39, 56, 58, 62, 58, 62, 57, 60, 62, 28, 28, 55, 55, 55, 58, 87, 74, 65, 75, 76, 63, 59, 76, 72, 25, 42, 72, 59, 90, 72, 80, 67, 81, 67, 65, 67, 70, 74, 109, 71, 71, 63, 45, 45, 45, 55, 48, 35, 57, 62, 56, 62, 57, 37, 62, 62, 27, 27, 56, 27, 95, 62, 60, 62, 62, 39, 50, 41, 61, 54, 81, 60, 54, 52, 45, 23, 45, 55, 28, 28, 49, 49, 60, 90, 75, 57],
  name: [30, 33, 50, 65, 61, 87, 73, 30, 33, 33, 59, 66, 32, 22, 32, 58, 64, 49, 63, 60, 66, 62, 64, 58, 60, 64, 32, 37, 64, 62, 64, 61, 77, 71, 63, 70, 72, 59, 54, 80, 76, 30, 30, 66, 50, 87, 79, 81, 60, 84, 62, 60, 53, 68, 71, 104, 65, 63, 60, 34, 54, 34, 51, 52, 38, 52, 60, 49, 60, 56, 33, 60, 56, 27, 27, 53, 26, 81, 56, 58, 60, 60, 39, 44, 29, 56, 50, 74, 50, 50, 50, 37, 33, 37, 58, 31, 31, 54, 54, 77, 92, 92, 56],
  display: [26, 25, 26, 50, 49, 77, 77, 15, 22, 22, 32, 47, 12, 30, 20, 33, 53, 33, 43, 43, 42, 44, 49, 44, 50, 49, 20, 20, 47, 47, 47, 41, 88, 59, 49, 62, 62, 49, 46, 66, 62, 24, 27, 57, 47, 78, 63, 76, 45, 77, 54, 49, 47, 58, 59, 81, 51, 53, 47, 17, 33, 17, 40, 42, 22, 46, 51, 44, 51, 49, 28, 50, 53, 25, 21, 46, 23, 77, 53, 52, 52, 51, 34, 41, 29, 52, 47, 67, 47, 47, 43, 26, 16, 26, 56, 13, 13, 26, 26, 53, 89, 61, 49]
}
/** body and bold: Instrument Sans 400/650. name: Jost 600. display: Forum. */
export type Face = keyof typeof WIDTHS

const INDEX = new Map([...CHARS].map((c, i) => [c, i]))
INDEX.set('\u00a0', 0)
const charWidth = (c: string, face: Face): number => {
  const i = INDEX.get(c) ?? INDEX.get(c.normalize('NFD')[0])
  // Anything else falls back to a system font; CJK and symbols are a full em.
  return (i === undefined ? (c > '\u2e7f' ? 100 : 72) : WIDTHS[face][i]) / 100
}

/** Width in the same unit as `size`. */
export const textWidth = (text: string, face: Face, size: number): number => {
  let w = 0
  for (const c of text) w += charWidth(c, face)
  return w * size
}

/** Marks a word that is set in the heavier name face, inside body text. */
const EMPHASIS = '\u0001'
/** Night text as it will be set: *INFO TOKENS* in the name face, :reminder: as wide as its mark. */
export const measuredNight = (text: string): string =>
  text.replace(/\*([^*\n]+)\*/g, (_, t: string) => t.split(' ').map((w) => EMPHASIS + w).join(' ')).replace(/:reminder:/g, 'OO')

/** Lines that greedy wrapping needs, erring on the high side by a hair. `indent` is space taken on the first line. */
export const lineCount = (text: string, face: Face, size: number, width: number, indent = 0): number => {
  const max = width / 1.012
  const space = textWidth(' ', face, size)
  let total = 0
  text.split('\n').forEach((paragraph, p) => {
    let lines = 1
    let x = p === 0 ? indent : 0
    for (const word of paragraph.split(/[^\S\u00a0]+|(?<=[-–—])(?=\S)/)) {
      const w = word.startsWith(EMPHASIS) ? textWidth(word.slice(1), 'name', size) : textWidth(word, face, size)
      if (x > 0 && x + space + w > max) { lines++; x = 0 }
      if (w > max) { const extra = Math.floor(w / max); lines += extra; x = w - extra * max } else x += (x > 0 ? space : 0) + w
    }
    total += lines
  })
  return total
}
