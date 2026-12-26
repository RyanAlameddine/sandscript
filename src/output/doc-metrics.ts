/**
 * Text measurement without a browser: advance widths of the almanac's fonts, in hundredths of an em. Pagination must give
 * the same answer in the preview, in print, in picture export and in unit tests, so nothing is measured in the DOM.
 */
const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~’‘“”–—…é"
const WIDTHS = {
  serif: [21, 28, 46, 53, 53, 77, 95, 26, 33, 33, 43, 53, 25, 34, 25, 42, 53, 34, 47, 40, 50, 34, 50, 50, 50, 49, 26, 26, 53, 53, 53, 35, 82, 81, 63, 81, 79, 60, 55, 82, 79, 33, 29, 72, 60, 92, 80, 85, 56, 84, 72, 60, 70, 82, 81, 111, 75, 71, 56, 29, 42, 29, 33, 21, 44, 46, 55, 45, 57, 47, 35, 49, 59, 28, 28, 55, 28, 83, 59, 55, 56, 56, 38, 39, 34, 58, 52, 75, 55, 50, 38, 27, 21, 27, 38, 26, 26, 46, 46, 50, 100, 76, 47],
  italic: [21, 25, 41, 53, 49, 77, 83, 24, 29, 29, 43, 51, 23, 28, 22, 42, 52, 31, 45, 39, 50, 37, 49, 47, 53, 50, 30, 30, 51, 51, 51, 41, 82, 77, 61, 76, 77, 63, 59, 77, 79, 33, 41, 77, 59, 91, 80, 82, 58, 81, 64, 48, 69, 83, 78, 105, 74, 69, 59, 27, 42, 27, 33, 21, 44, 52, 47, 42, 50, 40, 30, 44, 49, 25, 24, 45, 26, 76, 53, 45, 49, 51, 35, 33, 30, 53, 43, 68, 48, 41, 41, 27, 21, 27, 38, 24, 24, 41, 41, 50, 100, 67, 40],
  sans: [30, 33, 33, 61, 61, 89, 67, 22, 33, 33, 50, 60, 30, 33, 30, 28, 61, 61, 61, 61, 61, 61, 61, 61, 61, 61, 30, 30, 60, 60, 60, 44, 80, 61, 67, 61, 67, 61, 56, 67, 72, 33, 44, 67, 56, 83, 72, 67, 61, 67, 67, 61, 56, 72, 56, 83, 56, 56, 56, 33, 28, 33, 60, 50, 28, 50, 56, 50, 56, 50, 33, 50, 56, 28, 28, 50, 28, 83, 56, 50, 56, 56, 33, 44, 33, 56, 44, 67, 44, 44, 44, 33, 22, 33, 60, 28, 28, 50, 50, 50, 100, 100, 50],
  title: [40, 31, 32, 50, 62, 83, 62, 14, 33, 33, 34, 56, 24, 51, 23, 62, 71, 38, 64, 62, 67, 63, 59, 63, 61, 61, 28, 28, 56, 56, 56, 54, 88, 68, 60, 79, 81, 58, 54, 81, 78, 36, 39, 71, 60, 98, 79, 85, 55, 87, 62, 60, 65, 77, 72, 111, 76, 66, 81, 33, 28, 33, 47, 50, 33, 68, 60, 79, 81, 58, 54, 81, 78, 36, 39, 71, 60, 98, 79, 85, 55, 87, 62, 60, 65, 77, 72, 111, 76, 66, 81, 48, 20, 48, 54, 33, 33, 44, 44, 50, 100, 100, 44],
  logo: [55, 30, 40, 90, 50, 83, 83, 22, 30, 30, 50, 56, 21, 50, 20, 92, 38, 21, 33, 39, 31, 38, 38, 28, 30, 30, 20, 22, 56, 56, 56, 50, 83, 57, 64, 59, 62, 60, 50, 78, 53, 33, 53, 59, 48, 71, 51, 57, 52, 55, 52, 57, 51, 49, 50, 65, 57, 49, 68, 20, 28, 20, 47, 50, 33, 37, 31, 30, 37, 30, 34, 30, 38, 23, 23, 37, 21, 50, 35, 33, 35, 32, 34, 32, 33, 36, 33, 46, 38, 37, 40, 30, 20, 30, 54, 33, 33, 44, 44, 50, 100, 100, 44]
}
/** serif and italic: Goudy. sans: Trade Gothic, whose bold is as wide. title: Dumbledor. logo: Unlovable. */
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

/** Marks a word that is set in bold capitals, inside body text. */
const EMPHASIS = '\u0001'
/** Night text as it will be set: *INFO TOKENS* in bold capitals, :reminder: as wide as its mark. */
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
      const w = word.startsWith(EMPHASIS) ? textWidth(word.slice(1).toUpperCase(), 'serif', size * 0.9) : textWidth(word, face, size)
      if (x > 0 && x + space + w > max) { lines++; x = 0 }
      if (w > max) { const extra = Math.floor(w / max); lines += extra; x = w - extra * max } else x += (x > 0 ? space : 0) + w
    }
    total += lines
  })
  return total
}
