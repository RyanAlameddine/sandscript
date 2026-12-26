/** The "Fancy" sheet's drawings, after Trouble Brewing: a ram's skull among leaves beside the title, and two low sprays of twigs and white berries along the foot. */
import { dice } from './fancy-dice'
import { INK, PALE, blob, curve, draw, drift, fill, flick, hatch, inked, line, mix, n, nib, place, pools, rim, stroke, svg, wash, within, type Point } from './fancy-ink'
import { LIME, OCHRE, OLIVE, berries, leaf, sprig, tuft, twig, type Leafage } from './fancy-plants'

const BONE = '#f6f2e6'
const DUSK = '#857a78'
type Placer = (p: Point) => Point

/** A ram's horn in side view: a ribbed spiral that winds back, down and forward again. Units are the skull's own. */
const horn = (at: Placer, size: number, seed: number, id: string, far = false): string => {
  const roll = dice(seed)
  const [cx, cy, reach, from, sweep, wide] = [-8.6, 2.6, 8.1, 5.15, -6.15, 3.3]
  const edge = drift(roll, 12)
  /** A point `t` along the horn and `k` across it, from the outside of the curl (0) to the inside (1). */
  const on = (t: number, k: number, swell = 1): Point => {
    const a = from + sweep * t
    const w = wide * (1 - t) ** 0.72 + 0.1
    const r = reach * (1 - 0.6 * Math.max(0, t) ** 0.95) + w * (1 - 2 * k) * swell
    return at([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  // Growth rings, close together at the root and wider apart as the horn thins.
  const rings: number[] = []
  for (let t = 0.03; t < 0.94; t += 0.013 + roll() * 0.012 + t * 0.014) rings.push(t)
  const steps = 110
  const bump = (t: number): number => {
    const i = rings.findIndex((r) => r > t)
    if (i <= 0) return 1
    return 1 + 0.07 * Math.sin((Math.PI * (t - rings[i - 1])) / (rings[i] - rings[i - 1])) * (1 - t * 0.6) + 0.02 * edge(t)
  }
  const ts = Array.from({ length: steps + 1 }, (_, i) => i / steps)
  const outer = ts.map((t) => on(t, 0, bump(t)))
  const inner = ts.map((t) => on(t, 1))
  // The root is a ragged collar, not a clean cut.
  const collar = Array.from({ length: 9 }, (_, i) => on(-0.022 * Math.sin((Math.PI * (i + 1)) / 10) * (1 + 0.25 * edge(i / 9)), 1 - (i + 1) / 10))
  const shape = [...outer, ...inner.reverse(), ...collar]
  const band = (a: number, b: number, wob: (t: number) => number): string => line([...ts.map((t) => on(t, a + 0.05 * wob(t))), ...ts.map((t) => on(t, b)).reverse()], true)
  const [w1, w2] = [drift(roll, 9), drift(roll, 9)]
  const box = shape.reduce<[number, number, number, number]>((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [99, 99, -99, -99])
  let out = fill(line(shape, true), far ? '#a89c88' : '#cfc4ac')
    + within(id, line(shape, true),
      fill(band(0.5, 1, w1), '#6f6252', 0.5) + fill(band(0.78, 1, w2), '#4a3f36', 0.45)
      + fill(band(0.1, 0.3, w2), far ? '#cfc6b2' : '#f0eadb', 0.8)
      + pools([box[0], box[1], box[2] - box[0], box[3] - box[1]], ['#8f7a55', '#6f6252', '#e9e0c8'], 10, roll, 0.2, 0.14))
  let ridges = ''
  let ticks = ''
  rings.forEach((t, i) => {
    const full = i % 3 === 0 || roll() < 0.3
    const to = full ? 0.8 + roll() * 0.2 : 0.35 + roll() * 0.3
    const lead = 0.012 + (1 - t) * 0.012
    const ridge = curve([on(t, 0, bump(t)), on(t + lead, to * 0.5), on(t + lead * 0.4, to)], 5)
    if (full) ridges += fill(stroke(curve([on(t + 0.012, 0.03), on(t + lead + 0.012, to * 0.5), on(t + lead * 0.4 + 0.012, to)], 5), flick(0.75 * size * (1 - t * 0.6))), '#5d5143', 0.3)
    ridges += inked(ridge, flick((full ? 0.3 : 0.18) * size * (1 - t * 0.45), roll))
    if (roll() < 0.6) { const [a, b] = [on(t + 0.012, 0.02), on(t + 0.017, 0.16 + roll() * 0.14)]; ticks += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}` }
  })
  out += ridges + draw(ticks, 0.1 * size)
    + [[0.04, 0.2], [0.23, 0.31], [0.34, 0.52], [0.56, 0.63], [0.67, 0.8]].map(([a, b]) => draw(line(ts.filter((t) => t > a && t < b).map((t) => on(t, 0.33 + 0.05 * w1(t)))), 0.15 * size, PALE, 0.8)).join('')
    + rim(shape, 0.24 * size, roll)
  return out
}

/** A ram's skull seen from its right side, nose to the right; the eye socket is at the origin and it is about 28 long. */
const skull = (at: Placer, size: number, seed: number, id: string): string => {
  const roll = dice(seed)
  const through = (pts: Point[], per = 6, closed = false): Point[] => curve(pts, per, closed).map(at)
  const head = through([
    [-9.6, 1.4], [-9.3, -1.4], [-8.2, -3.8], [-6, -5.6], [-3, -6.3], [-0.4, -6], [1.8, -5.1], [3.6, -3.9],
    [6, -2.9], [9, -1.7], [12, -0.3], [14.6, 1.1], [16.2, 2.2], [16.6, 2.8],
    [15.3, 3], [13.9, 3.5], [13.2, 4.4], [13.7, 5.1],
    [15.2, 5.7], [17.2, 6.8], [18.5, 8.1], [18.7, 8.9], [18, 9.4],
    [16, 9.2], [13.6, 8.7], [11.4, 8.5], [9.4, 8.7],
    [6, 8.6], [2.6, 8.4], [1.2, 7.8], [-0.6, 7.5],
    [-2.6, 7.2], [-4.4, 6.5], [-6, 5.5], [-7.4, 5.9], [-8.6, 5.6], [-9.7, 4.3]
  ], 5, true)
  const patch = (pts: Point[], colour: string, opacity: number): string => wash(through(pts, 5, true), colour, opacity, roll)
  const pen = (pts: Point[], w: number): string => inked(through(pts), nib(w * size, roll))

  // Back teeth first, so the jaw sits over their roots.
  let teeth = ''
  let x = 2.4
  for (const [w, h] of [[1.7, 2.3], [1.6, 2.2], [1.4, 1.9], [1.15, 1.6], [1, 1.3], [0.85, 1]]) {
    const tooth = [[x, 8], [x + w, 8], [x + w * 0.97, 8.5 + h * 0.75], [x + w * 0.72, 8.5 + h], [x + w * 0.5, 8.5 + h * 0.7], [x + w * 0.26, 8.5 + h], [x + 0.04, 8.5 + h * 0.8]].map((p) => at(p as Point))
    teeth += fill(line(tooth, true), '#e6dcc0') + fill(line([tooth[0], tooth[1], mix(tooth[1], tooth[2], 0.6), mix(tooth[0], tooth[6], 0.6)], true), DUSK, 0.45) + rim(tooth, 0.2 * size, roll)
    x += w + 0.08
  }

  const shades = patch([[-10, 5.4], [-6, 4.6], [-1, 6.4], [3, 7.2], [9, 7.4], [13, 7.6], [18.4, 8.2], [19, 10], [-10, 9]], DUSK, 0.42)
    + patch([[1.6, 3.4], [5, 4], [8.6, 5.3], [11.4, 6.4], [10.4, 8], [5, 7.6], [1, 6.4]], DUSK, 0.36)
    + patch([[-10, -2], [-7.6, -3], [-6.8, 0], [-7.4, 3.2], [-10, 5]], DUSK, 0.5)
    + patch([[-4.4, -2.6], [-3, -0.8], [-3.2, 2], [-4.6, 3.6], [-6.4, 3.4], [-6.8, 0.4]], '#4a403c', 0.6)
    + patch([[10.6, 2.9], [13.4, 3.1], [13.5, 4.8], [12, 5.3], [10.8, 4.4]], DUSK, 0.5)
    + patch([[3.2, -0.6], [4.8, 0.4], [4.6, 2.2], [3.2, 2.8]], DUSK, 0.3)
  const stains = [[-2, -4.4, 2.6], [7, -0.6, 2.2], [15, 6.6, 1.8], [-6, 2, 2], [11, 2, 1.6]].map(([sx, sy, r]) => { const [px, py] = at([sx, sy]); return fill(line(blob(px, py, r * size, r * size * 0.6, roll, roll() * 3, 6, 0.4), true), '#c8a868', 0.22) }).join('')

  const socket = through([[-2, -0.2], [-1.3, -1.8], [0.4, -2.3], [2, -1.5], [2.6, 0.1], [2, 1.7], [0.3, 2.3], [-1.4, 1.6]], 5, true)
  const brow = through([[-2.9, 1.2], [-3.1, -0.8], [-2.2, -2.7], [-0.2, -3.5], [2, -3.1], [3.5, -1.6], [3.8, 0.4], [3.1, 2.4], [1.2, 3.5], [-0.8, 3.4], [-2.3, 2.6]], 5, true)
  const dots = [[4.1, 0.9, 0.34], [9.7, 4.3, 0.42], [6.4, -1.5, 0.2], [-1.6, -4.6, 0.22], [14.4, 7.4, 0.24], [0.6, 5.6, 0.2]].map(([dx, dy, r]) => { const [px, py] = at([dx, dy]); return fill(line(blob(px, py, r * size * 1.3, r * size, roll, 0.4, 5, 0.2), true), INK) }).join('')
  const shadeTo = (a: Point, b: Point, count: number, reach: Point): string => { const [p, q, o, r] = [at(a), at(b), at([0, 0]), at(reach)]; return hatch(p, q, count, [r[0] - o[0], r[1] - o[1]], roll) }

  return teeth
    + fill(line(head, true), BONE)
    + within(id, line(head, true), shades + stains)
    + fill(line(brow, true), BONE) + within(`${id}b`, line(brow, true), patch([[-3.4, 1], [0, 2.6], [3.6, 1.2], [3.4, 4], [-3, 4]], DUSK, 0.4))
    + fill(line(socket, true), '#241a17') + patch([[-1.6, 0.6], [-0.4, 1.5], [1.2, 1.4], [0.3, 2.1], [-1.2, 1.5]], '#7a675a', 0.55)
    + draw(shadeTo([2.2, 4.4], [8.6, 6.2], 9, [-0.55, 1.15]) + shadeTo([-9.2, -1], [-8.9, 3.4], 6, [1.3, 0.5]) + shadeTo([11, 3.3], [13, 3.6], 4, [-0.3, 1]) + shadeTo([10.5, 7.2], [16.4, 8.3], 7, [-0.3, 0.8]) + shadeTo([-5.4, -5.2], [-2.4, -5.8], 4, [0.25, 0.9]), 0.12 * size)
    + pen([[3.6, -1.9], [6.4, -0.9], [9.6, 0.4], [12.6, 2], [14.6, 2.9]], 0.16)
    + pen([[2.4, 3.5], [5, 4], [7.8, 5], [10, 6.2]], 0.2)
    + pen([[13.3, 4.7], [12.5, 6.2], [12.1, 7.4], [11.7, 8.5]], 0.14)
    + pen([[-1.7, 3.2], [-3.4, 3.9], [-5.2, 4.4], [-6.6, 4.4]], 0.22)
    + pen([[-7.9, -3.6], [-7.3, -1.6], [-7.7, 0.2], [-7.1, 1.8], [-7.9, 3.4]], 0.12)
    + pen([[-0.9, -5.9], [-0.3, -4.9], [-0.9, -4.1], [-0.2, -3.5]], 0.11)
    + pen([[8.2, -1.9], [8.6, -0.9], [8.1, 0]], 0.1)
    + dots
    + rim(brow, 0.2 * size, roll) + rim(socket, 0.26 * size, roll)
    + rim(head, 0.3 * size, roll)
}

/** Slender leaves for the sprays; the broad ones are kept for accents. */
const SLIM: Leafage = { ...OLIVE, wide: 0.17, tip: 1 }
const GRASS = ['#8d8a3c', '#a79a4c', '#6f7a38', '#b8a85e']

const emblem = (): string => {
  const at = place(21, 13.4, 0.03, 0.8)
  const roll = dice(7)
  return svg(44, 28,
    sprig([[12, 12], [8, 8], [4.4, 3.6]], OLIVE, { size: 4.2, leaves: 5, seed: 11 })
    + sprig([[11, 15], [7, 14.8], [3.6, 16.4]], OCHRE, { size: 3.4, leaves: 5, seed: 12 })
    + sprig([[12, 18], [8.4, 21.6], [4.6, 23.2]], OLIVE, { size: 4, leaves: 5, seed: 13 })
    + sprig([[17, 9], [18.6, 5], [22.6, 2.6]], LIME, { size: 3.6, leaves: 4, seed: 14, pairs: true, spread: 0.7 })
    + sprig([[25, 20], [31, 23.4], [38.4, 23.6]], OLIVE, { size: 4.2, leaves: 6, seed: 15 })
    + sprig([[20, 21], [23, 24.4], [28, 25.6]], OCHRE, { size: 3.2, leaves: 4, seed: 16 })
    + sprig([[26.4, 12], [30.6, 8], [36, 7.4]], OCHRE, { size: 3.4, leaves: 5, seed: 17 })
    + berries(13.6, 7.6, [[-1.3, -2.9, 0.95], [1, -3.3, 0.72], [2.3, -1.5, 0.85]], 21)
    + skull(at, 0.8, 3, 'bs')
    + horn(at, 0.8, 5, 'bh')
    + leaf(16.4, 21.4, 2.5, 5, OLIVE, roll) + leaf(17, 21.6, 0.6, 4.4, LIME, roll)
    + berries(16.8, 21.6, [[2.3, 1.5, 0.95], [0.2, 2.5, 0.8], [-2.2, 1.7, 0.66]], 22)
    + berries(36.4, 20.4, [[2, -1.3, 0.75], [3, 0.9, 0.9]], 23))
}

const left = (): string => {
  const roll = dice(31)
  return svg(66, 26,
    tuft(58, 26.4, 8, 6, GRASS, 41, -1.9, 1.1)
    + sprig([[62, 27], [57.4, 16.4], [49.6, 10], [41.6, 9]], OCHRE, { size: 4.2, leaves: 11, seed: 42, from: 0.24 })
    + sprig([[60.6, 27], [52, 19.8], [40, 16.6], [28, 18.6]], SLIM, { size: 4.4, leaves: 12, seed: 43, from: 0.16 })
    + twig([[59.6, 27], [54.4, 21.4], [51.6, 15]], 0.4, 44, 2)
    + berries(51.6, 15, [[-1.9, -2.4, 1.15], [0.9, -3, 0.9], [-3, -0.2, 0.8]], 45)
    + sprig([[58, 27], [49, 23.4], [39, 22.4], [31, 24.2]], OCHRE, { size: 3.4, leaves: 9, seed: 46, from: 0.14 })
    + berries(34.4, 17, [[-1.3, -1.9, 0.9], [1, -2.1, 0.72]], 48)
    + leaf(63, 26.8, -2.25, 8.6, OLIVE, roll) + leaf(61, 27, -2.8, 6.6, LIME, roll) + leaf(64.4, 26.8, -1.75, 5.8, OLIVE, roll)
    + tuft(44, 26.4, 4.6, 5, GRASS, 49, -1.8, 1.2)
    + sprig([[31, 27], [24, 24.6], [16.4, 24.8]], SLIM, { size: 2.8, leaves: 6, seed: 51 })
    + tuft(27, 26.4, 3.6, 4, GRASS, 50, -2, 1.1) + tuft(12, 26.4, 2.8, 3, GRASS, 52, -2.1, 0.9) + tuft(5, 26.4, 1.8, 2, GRASS, 53, -2, 0.7))
}

const right = (): string => {
  const roll = dice(32)
  return svg(66, 26,
    tuft(7, 26.4, 8, 5, GRASS, 61, -1.2, 1.1)
    + sprig([[4, 27], [8.4, 17], [15.6, 11], [22.6, 10.2]], SLIM, { size: 4.4, leaves: 10, seed: 62, from: 0.24 })
    + sprig([[5.4, 27], [13, 20.4], [22.4, 17.6], [31, 19]], LIME, { size: 3.6, leaves: 8, seed: 63, from: 0.2, pairs: true, spread: 0.85 })
    + sprig([[8, 27], [19.6, 22.6], [32, 21.6], [43.6, 23.8]], OCHRE, { size: 3.8, leaves: 12, seed: 64, from: 0.14 })
    + twig([[6.6, 27], [12.6, 22], [18.4, 15.6]], 0.4, 65, 2)
    + berries(18.4, 15.6, [[2.2, -2, 1.1], [-0.5, -3, 0.85], [3.2, 0.6, 0.78]], 66)
    + berries(38, 22.2, [[1.6, -2, 0.85], [-0.6, -2.3, 0.68], [3, -0.6, 0.62]], 69)
    + leaf(3, 26.8, -0.95, 8.4, OLIVE, roll) + leaf(1.6, 27, -1.45, 6.2, OLIVE, roll) + leaf(5.4, 27, -0.4, 6.4, OCHRE, roll)
    + tuft(24, 26.4, 4.4, 5, GRASS, 70, -1.3, 1.2)
    + sprig([[38, 27], [45, 24.8], [52, 25]], SLIM, { size: 2.7, leaves: 6, seed: 67 })
    + tuft(41, 26.4, 3.4, 4, GRASS, 71, -1.2, 1) + tuft(55, 26.4, 2.6, 3, GRASS, 73, -1.1, 0.9) + tuft(61.6, 26.4, 1.7, 2, GRASS, 74, -1.2, 0.7))
}

export const brewing = () => ({ emblem: emblem(), left: left(), right: right() })
