/** The painted parts of a token (by scripts/token-faces.py, after photographs of the printed ones): the paper, leaves for its nights and reminders, and the flower of a character that changes setup. */
import BMR from './token-bmr.webp'
import DUNE from './token-dune.webp'
import LOTUS from './token-flower.webp'
import BMR_LEFT from './token-leaf-bmr-left.webp'
import BMR_ONE from './token-leaf-bmr-one.webp'
import BMR_RIGHT from './token-leaf-bmr-right.webp'
import BMR_SIDE from './token-leaf-bmr-side.webp'
import SNV_LEFT from './token-leaf-snv-left.webp'
import SNV_ONE from './token-leaf-snv-one.webp'
import SNV_RIGHT from './token-leaf-snv-right.webp'
import SNV_SIDE from './token-leaf-snv-side.webp'
import TB_LEFT from './token-leaf-tb-left.webp'
import TB_ONE from './token-leaf-tb-one.webp'
import TB_RIGHT from './token-leaf-tb-right.webp'
import TB_SIDE from './token-leaf-tb-side.webp'
import SNV from './token-snv.webp'
import FACE_SMALL from './token-tb-small.webp'
import TB from './token-tb.webp'

/** Each printed edition has its own rosette, rim and leaves: Trouble Brewing lime leaves, Bad Moon Rising folded bat wings, Sects & Violets buds. Dune has its own paper and shares the wings. */
export type TokenEdition = 'tb' | 'bmr' | 'snv' | 'dune'
export const FACES: Record<TokenEdition, string> = { tb: TB, bmr: BMR, snv: SNV, dune: DUNE }
export { FACE_SMALL }

/** One alone, the ends of a row, what goes between them, and one for the sides; `east` if that was drawn for the right side. */
interface Leaves { one: string; left: string; right: string; side: string; east: boolean }
const WINGS: Leaves = { one: BMR_ONE, left: BMR_LEFT, right: BMR_RIGHT, side: BMR_SIDE, east: false }
const LEAF: Record<TokenEdition, Leaves> = {
  tb: { one: TB_ONE, left: TB_LEFT, right: TB_RIGHT, side: TB_SIDE, east: true },
  bmr: WINGS,
  snv: { one: SNV_ONE, left: SNV_LEFT, right: SNV_RIGHT, side: SNV_SIDE, east: true },
  dune: WINGS
}

/** A picture in the token's 200x200 box: the middle of its upper edge lies at (x, y), and `turn` is in degrees from hanging straight down. */
export interface Sprig { src: string; x: number; y: number; turn: number; width: number; height: number; mirror?: boolean }

const leaf = (src: string, x: number, y: number, turn: number, mirror = false, size = 1): Sprig => ({ src, x, y, turn, width: 22 * size, height: 28 * size, mirror })

/** As in print: a leaf at the top for each reminder, one on the left for the first night and one on the right for other nights. */
export const leaves = (edition: TokenEdition, reminders: number, first: boolean, other: boolean): Sprig[] => {
  const { one, left, right, side, east } = LEAF[edition]
  const gap = Math.min(11, 66 / Math.max(1, reminders - 1))
  // Smaller in a long row, clear of the text.
  const size = reminders > 5 ? 0.76 : reminders > 3 ? 0.86 : 0.95
  const top = Array.from({ length: reminders }, (_, i) => {
    const x = (i - (reminders - 1) / 2) * gap
    const y = 100 - Math.sqrt(100 ** 2 - x ** 2)
    if (reminders === 1) return leaf(one, 100, 0, 0, false, size)
    if (i === 0) return leaf(left, 100 + x, y, 0, false, size)
    // A row of three or more ends in a leaf that leans the other way.
    if (i === reminders - 1) return reminders > 2 && edition !== 'snv' ? leaf(left, 100 + x, y, 0, true, size) : leaf(right, 100 + x, y, 0, false, size)
    return leaf(edition === 'snv' ? one : i % 2 ? right : one, 100 + x, y, 0, false, size)
  })
  return [...top, ...(first ? [leaf(side, 0, 100, -90, east)] : []), ...(other ? [leaf(side, 200, 100, 90, !east)] : [])]
}

/** A lotus half off the rim, to the lower right. */
export const FLOWER: Sprig = { src: LOTUS, x: 175, y: 114, turn: 0, width: 54, height: 68 }
