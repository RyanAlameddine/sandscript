/** The painted parts of a token (by scripts/token-faces.py): leaves for its nights and reminders, and the flower of a character that changes setup. */
import DARK_1 from './token-leaf-dark-1.webp'
import DARK_2 from './token-leaf-dark-2.webp'
import DARK_3 from './token-leaf-dark-3.webp'
import DARK_4 from './token-leaf-dark-4.webp'
import GREEN_1 from './token-leaf-green-1.webp'
import GREEN_2 from './token-leaf-green-2.webp'
import GREEN_3 from './token-leaf-green-3.webp'
import GREEN_4 from './token-leaf-green-4.webp'
import LILY from './token-flower.webp'

/** The printed editions share one token and differ in its leaves: Bad Moon Rising has dark thorns, the others green leaves. */
export type LeafKind = 'green' | 'dark'
/** One alone, the left and right of a pair, and one for the sides. */
const LEAF: Record<LeafKind, [alone: string, left: string, right: string, side: string]> = { green: [GREEN_1, GREEN_2, GREEN_3, GREEN_4], dark: [DARK_1, DARK_2, DARK_3, DARK_4] }

/** A picture in the token's 200x200 box: the middle of its upper edge lies at (x, y), and `turn` is in degrees from hanging straight down. */
export interface Sprig { src: string; x: number; y: number; turn: number; width: number; height: number; mirror?: boolean }

const leaf = (src: string, x: number, y: number, turn: number, mirror = false): Sprig => ({ src, x, y, turn, width: 16, height: 26, mirror })

/** As in print: a leaf at the top for each reminder, one on the left for the first night and one on the right for other nights. */
export const leaves = (kind: LeafKind, reminders: number, first: boolean, other: boolean): Sprig[] => {
  const [alone, left, right, side] = LEAF[kind]
  const gap = Math.min(10, 62 / Math.max(1, reminders - 1))
  const top = Array.from({ length: reminders }, (_, i) => {
    const k = i - (reminders - 1) / 2
    const x = k * gap
    // The outermost lean outwards.
    const end = reminders > 2 && i === reminders - 1
    return leaf(reminders === 1 ? alone : i === 0 || end ? left : right, 100 + x, 99 - Math.sqrt(100 ** 2 - x ** 2), 0, end)
  })
  return [...top, ...(first ? [leaf(side, -1, 100, -90)] : []), ...(other ? [leaf(side, 201, 100, 90, true)] : [])]
}

/** A lily half off the rim, to the lower right. */
export const FLOWER: Sprig = { src: LILY, x: 175, y: 102, turn: 0, width: 54, height: 80 }
