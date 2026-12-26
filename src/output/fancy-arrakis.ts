/** The "Dune" sheet's drawings: a sandworm breaking the surface beside the title, and two low stretches of desert along the foot, one with a crysknife left standing and one with the mouse under Arrakis's two moons. */
import { dice } from './fancy-dice'
import { INK, PALE, blob, curve, draw, drift, fill, grit, hatch, inked, line, n, nib, place, pools, rim, stroke, svg, wash, within, type Point, type Roll } from './fancy-ink'
import { DRY, SAGE, sprig, tuft, twig, type Leafage } from './fancy-plants'

/** Sand in sun, in general, in shade and in deep shade. */
const SAND = ['#f0d49c', '#dfb068', '#b9783a', '#8a4f25']
const HIDE = ['#eed3a2', '#c39561', '#6e4a2c', '#3d281a']
const STRAW = ['#c9a552', '#b08a3e', '#dcc27a', '#a3823c']
type Placer = (p: Point) => Point

/** A dune under its crest line, down to `under`: a shaded slip face away from the light, and ripples the wind has left. */
const dune = (crest: Point[], under: Point[], slip: Point[] | null, seed: number, id: string, ripples = 4): string => {
  const roll = dice(seed)
  const top = curve(crest, 10)
  const d = line([...top, ...curve(under, 6)], true)
  const xs = top.map((p) => p[0])
  const ys = [...top, ...under].map((p) => p[1])
  const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
  let lines = ''
  for (let i = 1; i <= ripples; i++) {
    const drop = i * (0.75 + roll() * 0.45)
    const a = Math.floor(roll() * top.length * 0.55)
    const b = Math.min(top.length, a + Math.floor(top.length * (0.18 + roll() * 0.35)))
    const wob = drift(roll, 6)
    lines += line(top.slice(a, b).map(([x, y], k): Point => [x + drop * 0.7, y + drop + 0.22 * wob(k / (b - a))]))
  }
  return fill(d, SAND[1])
    + within(id, d, (slip ? wash(curve(slip, 6, true), SAND[2], 0.8, roll) : '') + pools(box, [SAND[0], SAND[0], SAND[2]], 9, roll, 0.4, 0.1) + draw(lines, 0.13, SAND[3], 0.6))
    + inked(top, nib(0.28, roll, 0.08))
}

/** The edge of a shape inked in a few separate strokes, as a quick hand leaves it. */
const broken = (pts: Point[], w: number, roll: Roll, runs = 5): string => {
  let out = ''
  const each = pts.length / runs
  const shift = Math.floor(roll() * each)
  for (let i = 0; i < runs; i++) {
    const from = Math.floor(i * each + roll() * each * 0.12)
    const to = Math.floor((i + 1) * each - roll() * each * 0.1)
    out += inked(Array.from({ length: to - from + 1 }, (_, k) => pts[(from + k + shift) % pts.length]), nib(w * (0.8 + roll() * 0.5), roll, 0.3))
  }
  return out
}

/** A clod of sand in the air. */
const clod = (x: number, y: number, r: number, roll: Roll): string => {
  const shape = blob(x, y, r, r * 0.7, roll, roll() * 3, 5, 0.3)
  return fill(line(shape, true), roll() < 0.5 ? SAND[1] : SAND[2]) + rim(shape, 0.09 + r * 0.08, roll)
}

/** A sandworm along `pts`, tail first: it rears, bends over and turns its open mouth towards us. `girth` is half its width from tail to head. */
const worm = (pts: Point[], girth: number[], seed: number, id: string): string => {
  const roll = dice(seed)
  const spine = curve(pts, 16)
  const last = spine.length - 1
  // Armour plates of uneven length: each slides out from under the one behind.
  const rings: number[] = []
  for (let i = 4; i < last - 4; i += 3 + Math.floor(roll() * 6)) rings.push(i)
  const size = (t: number): number => { const x = t * (girth.length - 1); const i = Math.min(girth.length - 2, Math.floor(x)); const u = x - i; const s = u * u * (3 - 2 * u); return girth[i] * (1 - s) + girth[i + 1] * s }
  const frames = spine.map((c, i) => {
    const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(last, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const along: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    const t = i / last
    const ease = Math.max(0, Math.min(1, (t - 0.2) / 0.8))
    const next = rings.findIndex((r) => r >= i)
    const [from, to] = [next > 0 ? rings[next - 1] : next === 0 ? 0 : rings[rings.length - 1], next >= 0 ? rings[next] : last]
    const part = (i - from) / Math.max(1, to - from)
    // Seen from below where it leaves the ground and from in front at the head, so the plates' edges curve one way and then the other.
    return { c, along, side: [-along[1], along[0]] as Point, w: size(t) * (1 + 0.075 * part + 0.02 * Math.sin(Math.PI * part)), tilt: -0.16 + 0.76 * ease * ease * (3 - 2 * ease), t }
  })
  type Frame = (typeof frames)[number]
  /** A point on the near side of the worm: `s` runs from its lit edge (-1) to its shaded edge (1), and `back` slides it towards the tail. */
  const skin = (f: Frame, s: number, back = 0): Point => {
    const bulge = -Math.sqrt(Math.max(0, 1 - s * s)) * f.tilt - back
    return [f.c[0] + (f.side[0] * s + f.along[0] * bulge) * f.w, f.c[1] + (f.side[1] * s + f.along[1] * bulge) * f.w]
  }
  const across = (f: Frame, from = -1, to = 1, back = 0, steps = 16): Point[] => Array.from({ length: steps + 1 }, (_, i) => skin(f, from + ((to - from) * i) / steps, back))
  const head = frames[last]
  const body = [...frames.map((f) => skin(f, -1)), ...across(head).slice(1, -1), ...frames.map((f) => skin(f, 1)).reverse()]
  const strip = (a: number, b: number, wob: (t: number) => number): string => line([...frames.map((f) => skin(f, a + 0.1 * wob(f.t))), ...frames.map((f) => skin(f, b)).reverse()], true)
  const xs = body.map((p) => p[0])
  const ys = body.map((p) => p[1])
  let plates = ''
  let form = ''
  let pits = ''
  rings.forEach((r, k) => {
    const f = frames[r]
    // A chipped edge: it wanders, and here and there a piece has broken out.
    const chip = drift(roll, 12)
    const notch = [roll(), roll()]
    const edge = Array.from({ length: 25 }, (_, i): Point => { const u = i / 24; return skin(f, -1 + 2 * u, -0.05 * chip(u) - (notch.some((at) => Math.abs(u - at) < 0.035) ? 0.09 : 0)) })
    const wob = drift(roll, 4)
    plates += fill(line([...edge, ...across(f, -1, 1, -0.2).reverse()], true), HIDE[3], 0.34)
      + draw(line(across(f, -0.86, -0.12, 0.1, 8)), 0.17, PALE, 0.7)
      + inked(edge, (u) => (0.13 + 0.3 * u) * (1 + 0.3 * wob(u)))
    // Hatching runs round the body, on its shaded side, never along it.
    const before = k > 0 ? rings[k - 1] : 0
    for (let j = before + 1; j < r; j++) {
      if (roll() < 0.45) continue
      const [a, b] = [0.3 + roll() * 0.3, 0.78 + roll() * 0.2]
      form += line(across(frames[j], a, b, 0, 5))
    }
    for (let j = 0; j < 3; j++) { const p = skin(frames[Math.max(0, r - 1 - Math.floor(roll() * 3))], -0.8 + roll() * 1.5, 0.12); pits += `M${n(p[0])} ${n(p[1])}h.01` }
  })

  /** A point in the mouth: `r` from its middle (0) to the rim (1), `a` around, `deep` down the throat. */
  const maw = (r: number, a: number, deep = 0): Point => {
    const [u, v] = [Math.cos(a) * r, Math.sin(a) * r * head.tilt - deep]
    return [head.c[0] + (head.side[0] * u + head.along[0] * v) * head.w, head.c[1] + (head.side[1] * u + head.along[1] * v) * head.w]
  }
  const round = (r: number, deep: number, wob: (t: number) => number, k = 0.05): Point[] => Array.from({ length: 40 }, (_, i) => maw(r * (1 + k * wob(i / 40)), (i / 40) * Math.PI * 2, deep))
  /** One of the thick lobes round the mouth, peeled outwards and back. Those on the near side lie back along the body. */
  const lobe = (mid: number, half: number, reach: number): string => {
    const near = Math.sin(mid) < 0
    const curl = near ? 0.95 : 0.3
    const lumps = drift(roll, 5)
    const at = (u: number, k: number, sunk = 0): Point => { const r = 0.82 + reach * k * (1 - Math.abs(u) ** 2.6) ** 0.5 * (1 + 0.1 * lumps((u + 1) / 2)); return maw(r, mid + half * u, (r - 0.82) * curl + sunk) }
    const us = Array.from({ length: 15 }, (_, i) => -1 + i / 7)
    const face = [...us.map((u) => at(u, 1)), ...us.map((u) => maw(0.8, mid + half * u)).reverse()]
    const under = [...us.map((u) => at(u, 1.04, 0.16)), ...us.map((u) => maw(0.8, mid + half * u, 0.1)).reverse()]
    let folds = ''
    for (const u of [-0.5, 0, 0.5]) folds += line([0.12, 0.4, 0.7, 0.9].map((k) => at(u + (roll() - 0.5) * 0.2, k)))
    return fill(line(under, true), HIDE[2]) + rim(under, 0.2, roll)
      + fill(line(face, true), '#d39f6b')
      + fill(line([...us.map((u) => at(u, 0.42)), ...us.map((u) => maw(0.8, mid + half * u)).reverse()], true), '#8a3b22', 0.5)
      + fill(line([...us.map((u) => at(u, 1)), ...us.map((u) => at(u, 0.8)).reverse()], true), HIDE[0], 0.55)
      + draw(folds, 0.12, HIDE[3], 0.85)
      + rim(face, 0.24, roll)
  }
  const lobes = Array.from({ length: 6 }, (_, i) => ({ mid: ((i + 0.3 + (roll() - 0.5) * 0.3) / 6) * Math.PI * 2, half: 0.5 + roll() * 0.12, reach: 0.5 + roll() * 0.28 }))
  const petals = (near: boolean): string => lobes.filter((l) => Math.sin(l.mid) < 0 === near).sort((a, b) => Math.abs(Math.cos(b.mid)) - Math.abs(Math.cos(a.mid))).map((l) => lobe(l.mid, l.half, l.reach)).join('')
  /** A ring of curved fangs of uneven length. */
  const fangs = (r: number, reach: number, count: number, deep: number, colour: string, shade: string, edge: number): string => {
    let out = ''
    for (let i = 0; i < count; i++) {
      const a = ((i + (roll() - 0.5) * 0.4) / count) * Math.PI * 2
      const half = (Math.PI / count) * (0.5 + roll() * 0.2)
      const l = reach * (0.55 + roll() * 0.75)
      const hook = (roll() - 0.3) * 0.3
      const fang = [...curve([maw(r, a - half, deep), maw(r - l * 0.55, a - half * 0.5 + hook * 0.5, deep - 0.03), maw(r - l, a + hook, deep - 0.06)], 4), ...curve([maw(r - l * 0.5, a + half * 0.45 + hook * 0.3, deep - 0.03), maw(r, a + half, deep)], 4)]
      out += fill(line(fang, true), colour) + fill(line(fang.slice(4), true), shade, 0.5) + rim(fang, edge, roll)
    }
    return out
  }

  return fill(line(body, true), HIDE[1])
    + within(id, line(body, true),
      fill(strip(0.15, 1, drift(roll, 7)), HIDE[2], 0.45) + fill(strip(0.58, 1, drift(roll, 7)), HIDE[3], 0.5)
      + fill(strip(-0.84, -0.3, drift(roll, 7)), HIDE[0], 0.6)
      + pools([Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)], [HIDE[0], HIDE[2], '#a8622c'], 12, roll, 0.22, 0.1)
      + plates + draw(form, 0.09, INK, 0.75) + draw(pits, 0.24, HIDE[3], 0.7))
    + rim(body, 0.3, roll)
    + petals(false)
    + fill(line(round(0.82, 0, drift(roll, 9)), true), '#6e2516') + fill(line(round(0.62, 0.07, drift(roll, 7)), true), '#3d120c') + fill(line(round(0.42, 0.14, drift(roll, 7)), true), '#170504')
    + fangs(0.6, 0.26, 9, 0.07, '#b89a70', '#5d3a22', 0.1)
    + fangs(0.83, 0.5, 12, 0, '#f8f1dc', '#b9a27c', 0.14)
    + rim(round(0.82, 0, drift(roll, 9), 0.02), 0.16, roll)
    + petals(true)
}

/** A crysknife, hilt up: a milky blade carved from a worm's tooth, bound to a wrapped grip. The binding is at the origin and the blade points down. */
const crysknife = (at: Placer, size: number, seed: number): string => {
  const roll = dice(seed)
  const through = (pts: Point[], per = 6, closed = false): Point[] => curve(pts, per, closed).map(at)
  // A fang's outline: swollen at the root, hooked, and nowhere quite straight.
  const back: Point[] = [[-1.25, 0], [-1.75, 1.6], [-1.65, 4], [-0.95, 6.2], [0.3, 8.2], [1.9, 9.9], [3.5, 11.2]]
  const edge: Point[] = [[2.9, 10], [1.9, 8.2], [1.3, 6], [1.15, 3.6], [1.1, 1.8], [1.3, 0]]
  const blade = [...through(back), ...through(edge)]
  const core = through([[0.2, 0], [-0.25, 2.4], [-0.1, 4.8], [0.7, 7], [2, 9.2], [3.3, 10.8]])
  const grain = [[-0.9, 0.5, -1.05, 3.4, -0.3, 6], [0.55, 0.6, 0.4, 3, 0.9, 5.4], [-0.5, 4.4, 0.6, 7.2, 2, 9]].map((g) => line(through([[g[0], g[1]], [g[2], g[3]], [g[4], g[5]]], 5))).join('')
  const grip = through([[-0.85, -0.7], [-1.05, -3.1], [-0.8, -5.7], [0.8, -5.7], [1.05, -3.1], [0.85, -0.7]], 5, true)
  const collar = through([[-1.35, -0.9], [0, -1.05], [1.4, -0.9], [1.5, 0.1], [0, 0.35], [-1.45, 0.1]], 4, true)
  const knob = through([[-0.95, -5.6], [-1.15, -6.5], [-0.6, -7.3], [0.3, -7.45], [1.05, -6.8], [1, -5.6]], 5, true)
  const cord = through([[0.7, -6.4], [2.1, -6.2], [3, -4.8], [2.8, -3.2], [3.3, -1.9]])
  let wraps = ''
  for (let i = 0; i < 7; i++) { const [a, b] = [at([-1.02, -1.4 - i * 0.66]), at([1.02, -0.85 - i * 0.66])]; wraps += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}` }
  let binds = ''
  for (const y of [-0.6, -0.25, 0.1]) { const [a, b] = [at([-1.4, y]), at([1.42, y + 0.12])]; binds += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}` }
  const bead = blob(...at([3.35, -1.5]), 0.42 * size, 0.42 * size, roll, 0, 6, 0.1)
  return fill(line(blade, true), '#f6f0de')
    + fill(line([...through(back), ...core.reverse()], true), '#a9b7b6', 0.5)
    + fill(line([...through(back), ...through([[3.2, 10.9], [1.4, 9], [-0.2, 6.6], [-1.1, 4], [-1.2, 1.6], [-0.9, 0]])], true), '#7d8f93', 0.35)
    + draw(grain, 0.08 * size, '#8d8468', 0.7)
    + draw(line(through([[0.8, 0.8], [0.78, 3.4], [1.05, 5.8], [1.7, 7.6]])), 0.16 * size, '#fffdf4', 0.9)
    + rim(blade, 0.22 * size, roll)
    + fill(line(grip, true), '#24486b') + draw(wraps, 0.2 * size, '#7ea2bf', 0.75) + draw(wraps, 0.07 * size) + rim(grip, 0.2 * size, roll)
    + fill(line(collar, true), '#9a6a3c') + draw(binds, 0.09 * size) + rim(collar, 0.18 * size, roll)
    + fill(line(knob, true), '#e6d7b6') + fill(line(through([[0.2, -7.3], [1.05, -6.8], [1, -5.6], [0.2, -5.7]], 4, true), true), '#9c8762', 0.5) + rim(knob, 0.18 * size, roll)
    + inked(cord, nib(0.16 * size, roll, 0.6), '#7a2f08')
    + fill(line(bead, true), '#cf6f1c') + rim(bead, 0.12 * size, roll)
}

/** Muad'Dib, the kangaroo mouse of the desert, crouched and listening; it faces left, its long feet are on y = 3.4 and its body is about 9 long. */
const mouse = (at: Placer, size: number, seed: number, id: string): string => {
  const roll = dice(seed)
  const through = (pts: Point[], per = 6, closed = false): Point[] => curve(pts, per, closed).map(at)
  const body = through([
    [-5.3, -2.1], [-4.3, -3], [-3, -3.65], [-1.8, -3.7], [-0.5, -3.1], [1.2, -2.7], [2.9, -1.5], [3.95, 0.3], [3.95, 1.9], [3.35, 2.85],
    [3.45, 3.35], [1, 3.45], [-1, 3.4], [-0.95, 3], [0.6, 2.85], [1.5, 2.55], [0.5, 1.7], [-0.7, 1.35], [-2, 0.7], [-2.9, 1.05], [-3.3, 0.6], [-2.6, -0.05], [-3.1, -0.8], [-4.1, -1.3], [-5, -1.6]
  ], 5, true)
  const ear = (dx: number, dy: number, k: number): Point[] => through(([[-2.5, -3.5], [-3, -5.2], [-2.4, -6.7], [-1.2, -7], [-0.4, -5.6], [-0.8, -3.5]] as Point[]).map(([x, y]): Point => [(x + 1.6) * k - 1.6 + dx, (y + 3.5) * k - 3.5 + dy]), 5, true)
  const tail = through([[3.8, 1.3], [5.6, 2.5], [7.7, 2.6], [9.5, 1.4], [10.5, -0.7], [10.7, -2.7]])
  const [far, near] = [ear(1.15, 0.15, 0.86), ear(0, 0, 1)]
  const eye = blob(...at([-3.35, -2.45]), 0.44 * size, 0.46 * size, roll, 0, 6, 0.08)
  const spot = (p: Point): string => `M${n(at(p)[0])} ${n(at(p)[1])}h.01`
  const lines = (list: Point[][]): string => list.map((l) => line(l.map(at))).join('')
  const shadeTo = (a: Point, b: Point, count: number, reach: Point): string => { const [o, r] = [at([0, 0]), at(reach)]; return hatch(at(a), at(b), count, [r[0] - o[0], r[1] - o[1]], roll) }
  const brush = at([10.7, -2.9])
  const turn = Math.atan2(at([0, -1])[1] - at([0, 0])[1], at([0, -1])[0] - at([0, 0])[0])
  return inked(tail, nib(0.3 * size, roll, 0.45), '#7a5532')
    + fill(line(blob(brush[0], brush[1], 1.15 * size, 0.42 * size, roll, turn, 7, 0.3), true), '#3f2a1b')
    + draw(lines([[[10.5, -3.4], [10.2, -4.4]], [[10.9, -3.4], [11.2, -4.3]], [[10.7, -3.5], [10.75, -4.6]]]), 0.1 * size)
    + fill(line(far, true), '#a87a4d') + broken(far, 0.15 * size, roll, 3)
    + fill(line(body, true), '#d3a86f')
    + within(id, line(body, true),
      wash(through([[-4.6, -1.4], [-2.4, -0.6], [-0.6, 1], [1.4, 2.6], [1, 3.6], [-3.4, 1.4]], 5, true), '#f7ecd3', 0.95, roll)
      + wash(through([[-0.6, -3.2], [2.8, -1.6], [4.1, 0.4], [4.1, 3], [2.6, 3], [3, 0.6], [1.6, -1.2]], 5, true), '#8a5c32', 0.55, roll)
      + wash(through([[-4, -3.2], [-2.4, -3.8], [-1.4, -3.6], [-2.6, -2.9]], 4, true), '#8a5c32', 0.4, roll))
    + draw(shadeTo([1.3, -2.3], [3.7, 0.2], 6, [-0.5, 0.75]) + shadeTo([2.3, 1.2], [3.6, 2.4], 4, [-0.7, 0.2]) + shadeTo([-0.4, 1.7], [1.2, 2.5], 3, [0.35, -0.5]), 0.09 * size)
    + inked(through([[0.3, -1.9], [1.9, -1.1], [2.7, 0.5], [2.3, 2.1], [1.5, 2.6]]), nib(0.15 * size, roll))
    + draw(lines([[[-0.9, 3.2], [0.2, 3.15]], [[-2.9, 0.75], [-2.5, 0.6]]]), 0.08 * size)
    + broken(body, 0.2 * size, roll, 6)
    + fill(line(near, true), '#d3a86f') + wash(ear(0, 0.45, 0.6), '#c98f7a', 0.9, roll) + broken(near, 0.17 * size, roll, 3)
    + fill(line(eye, true), INK) + draw(spot([-3.5, -2.62]), 0.2 * size, PALE)
    + fill(line(blob(...at([-5.25, -2]), 0.22 * size, 0.18 * size, roll, 0, 5, 0.1), true), INK)
    + draw(lines([[[-4.9, -1.9], [-6.5, -2.6]], [[-4.9, -1.75], [-6.6, -1.6]], [[-4.8, -1.6], [-6.2, -0.7]], [[-4.9, -2], [-6, -3.3]]]), 0.06 * size, INK, 0.8)
}

/** A moon: a true disc with one crescent of shade down its far side and a few craters. */
const moon = (x: number, y: number, r: number, tones: [string, string, string], seed: number, id: string): string => {
  const roll = dice(seed)
  const ring = (cx: number, cy: number, rad: number): Point[] => Array.from({ length: 40 }, (_, i): Point => [cx + Math.cos(i * 0.15708) * rad, cy + Math.sin(i * 0.15708) * rad])
  const disc = ring(x, y, r)
  let craters = ''
  let lips = ''
  for (const [a, d, k] of [[3.6, 0.5, 0.17], [2.3, 0.3, 0.1], [4.6, 0.62, 0.09], [1.2, 0.1, 0.13], [3, 0.74, 0.07]]) {
    const [cx, cy, cr] = [x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, k * r * (0.8 + roll() * 0.4)]
    craters += line(ring(cx, cy, cr), true)
    lips += line(ring(cx, cy, cr).slice(18, 34))
  }
  // Everything outside a second disc, set up and to the left, is the crescent.
  return fill(line(disc, true), tones[2])
    + within(id, line(disc, true), fill(line(ring(x - r * 0.4, y - r * 0.34, r * 1.03), true), tones[0])
      + pools([x - r, y - r, r * 1.5, r * 1.5], [tones[1]], 4, roll, 0.4, 0.16)
      + fill(craters, tones[1], 0.75) + draw(lips, 0.1, tones[2], 0.9))
    + rim(disc, 0.16, roll)
}

/** A stone half sunk in the sand. */
const stone = (x: number, y: number, r: number, roll: Roll): string => {
  const shape = blob(x, y, r, r * 0.62, roll, 0, 6, 0.25)
  return fill(line(shape, true), '#b99f7f') + fill(line(blob(x + r * 0.25, y + r * 0.22, r * 0.8, r * 0.4, roll, 0, 6, 0.2), true), '#6f5a47', 0.5) + rim(shape, 0.14, roll)
}

const SCRUB: Leafage = { ...SAGE, wide: 0.24 }
const PARCHED: Leafage = { ...DRY, wide: 0.15 }

const emblem = (): string => {
  const roll = dice(5)
  // Sand thrown up in a ragged crown behind the worm, and a heap shouldered aside in front of it.
  const crown = curve([[1.4, 25], [0.5, 22.3], [2.3, 23.3], [1.9, 19.9], [3.9, 22], [4.4, 18], [6, 21.2], [7, 19.4], [8.2, 21.6], [12.4, 21.4], [13.8, 18.4], [14.6, 21], [17, 17.9], [16.9, 21.6], [19.4, 20], [18.6, 22.8], [21, 22.5], [19.6, 25.2]], 3, true)
  const top = curve([[1.6, 25.6], [2.3, 24], [3.6, 23.5], [4.4, 22.3], [5.6, 23.2], [7.2, 21.7], [8.4, 22.7], [9.8, 22.3], [11.4, 21.4], [12.6, 22.5], [14.2, 22], [15.4, 20.9], [16.2, 22.6], [17.8, 23.4], [19.6, 24.6], [20.6, 25.4]], 4)
  const heap = line([...top, ...curve([[20.4, 26.4], [17, 27.4], [12, 27.8], [7, 27.4], [3.4, 27.6], [1.2, 26.7]], 6)], true)
  const flecks = [[41.6, 26.3, 0.9, 0.24], [43.1, 26.6, 0.4, 0.14], [0.9, 26.6, 0.5, 0.16], [38.6, 27.3, 0.7, 0.16]].map(([x, y, rx, ry]) => fill(line(blob(x, y, rx, ry, roll, 0, 6, 0.3), true), SAND[1])).join('')
  let air = ''
  for (let i = 0; i < 12; i++) { const a = i < 6 ? -3 + roll() * 0.9 : -1 + roll() * 0.9; const d = 6 + roll() * 5; air += clod(10 + Math.cos(a) * d * 1.3, 23.4 + Math.sin(a) * d * 0.9, 0.2 + roll() * 0.32, roll) }
  return svg(44, 28,
    fill(line(crown, true), SAND[1])
    + within('ac', line(crown, true), wash(curve([[12, 17], [22, 17], [22, 26], [13, 26], [14.4, 21]], 4, true), SAND[2], 0.8, roll) + pools([0, 18, 9, 7], [SAND[0]], 5, roll, 0.6, 0.12))
    + broken(crown, 0.2, roll, 7)
    + worm([[8.9, 26], [9.7, 21.5], [13.6, 14.6], [20.6, 10.2], [27.8, 10], [33.2, 13.2]], [5.7, 5.3, 4.6, 4.7, 5.5, 5.2], 2, 'aw')
    + dune([[0.8, 25.7], [3, 24.7], [9, 24.3], [16, 24.5], [23, 25], [30, 24.7], [36, 25.3], [40.6, 26.1]],
      [[40.9, 26.7], [38, 26.5], [36.4, 27.2], [33, 26.9], [30.6, 27.6], [26, 27.3], [22, 27.8], [17, 27.4], [12, 27.8], [7, 27.4], [3.4, 27.6], [1.2, 26.7]],
      [[17, 24.5], [23, 25], [30, 24.8], [34.6, 25.5], [28, 26.8], [18, 26.6]], 1, 'ag', 2)
    + flecks
    + fill(heap, SAND[1])
    + within('ah', heap, wash(curve([[12.4, 21], [17, 21.6], [21, 25], [20, 27.4], [10, 27.4], [13, 24.6]], 5, true), SAND[2], 0.8, roll) + pools([2, 21.5, 12, 5], [SAND[0], SAND[0], SAND[2]], 8, roll, 0.55, 0.1))
    + draw(line(curve([[5.6, 23.2], [6.2, 24.4], [5.8, 25.6]], 4)) + line(curve([[8.4, 22.7], [9.2, 24], [8.9, 25.5]], 4)) + line(curve([[12.6, 22.5], [13.5, 23.8], [13.3, 25.2]], 4)) + line(curve([[16.2, 22.6], [16.4, 23.8], [15.9, 24.8]], 4)) + line(curve([[3.6, 23.5], [3.3, 24.6], [3.7, 25.6]], 4)), 0.13)
    + inked(top, nib(0.3, roll, 0.1))
    + air
    + draw(grit(10, 19, 21, 9, 26, roll), 0.2, SAND[2]) + draw(grit(10, 20, 19, 8, 14, roll), 0.3, SAND[3]))
}

const left = (): string => {
  const roll = dice(8)
  const knife = place(41.2, 15.6, 0.22, 0.94)
  return svg(66, 26,
    sprig([[60, 24], [58.6, 16.4], [55, 9.6]], SCRUB, { size: 2.8, leaves: 8, seed: 81, from: 0.3 })
    + sprig([[61, 24], [62.4, 16], [61.6, 8.6]], SCRUB, { size: 2.6, leaves: 8, seed: 82, from: 0.3 })
    + twig([[60.4, 24], [57, 18.6], [52, 15]], 0.36, 83, 3)
    + sprig([[61.6, 24], [64.6, 19], [65.2, 14.4]], PARCHED, { size: 2.4, leaves: 5, seed: 84, from: 0.3 })
    + dune([[19, 26.6], [30, 23.8], [42, 21.6], [52, 21.2], [60, 22.5], [66.4, 23.4]], [[66.4, 26.6], [19, 26.6]], [[45, 21.4], [52, 21.2], [60, 22.5], [66.4, 23.4], [66.4, 26.6], [55, 26.6], [49, 23.6]], 85, 'al1', 4)
    // The blade is cut off where it enters the sand, and a little heap hides the cut.
    + within('ak', 'M0 0H66V23.2L38 22.9L0 23.4Z', crysknife(knife, 0.94, 86))
    + fill(line(blob(41.9, 24, 4.6, 0.55, roll, 0.12, 8, 0.25), true), SAND[3], 0.45)
    + (() => { const mound = curve([[37.4, 23.9], [38.4, 23], [39.6, 22.5], [40.6, 22.9], [41.4, 22.3], [42.4, 22.7], [43, 23.5], [42, 24.2], [39.4, 24.3]], 4, true); return fill(line(mound, true), SAND[1]) + fill(line(curve([[40.8, 22.6], [42.6, 22.9], [43, 23.6], [41.6, 24.3], [40.6, 23.6]], 4, true), true), SAND[2], 0.6) + inked(mound.slice(0, 25), nib(0.2, roll, 0.1)) })()
    + draw(grit(40.4, 23.6, 7, 1.2, 8, roll), 0.2, SAND[3])
    + tuft(51.4, 21.6, 9.4, 7, STRAW, 87, -1.75, 1.3, true)
    + stone(55.4, 22.4, 1.1, roll) + stone(57.2, 22.9, 0.7, roll)
    + dune([[1.6, 26.6], [11, 25.2], [21, 24.2], [30, 24.9], [36, 26.6]], [[36, 26.6], [1.6, 26.6]], null, 88, 'al2', 3)
    + tuft(30.4, 24.9, 6, 5, STRAW, 89, -1.85, 1.2, true)
    + tuft(17, 24.8, 4.2, 4, STRAW, 90, -1.9, 1.1, true)
    + stone(24.6, 25, 0.8, roll)
    + tuft(7, 25.9, 2.6, 3, STRAW, 91, -2, 0.9))
}

const right = (): string => {
  const roll = dice(9)
  const sits = place(26.4, 19.3, -0.06, 0.82, true)
  const wisp = (x: number, y: number, l: number, w: number): string => fill(stroke(curve([[x, y], [x + l * 0.5, y - 0.3], [x + l, y + 0.15]], 6), nib(w, roll, 0.05)), '#f6ead0', 0.9)
  return svg(66, 26,
    moon(41, 20.4, 4.3, ['#fdf7e4', '#e4cf9f', '#bd8f58'], 92, 'am1') + moon(51.4, 14.2, 2.1, ['#f4f3ea', '#c3cdd2', '#7b93a1'], 93, 'am2')
    + wisp(46.6, 14.9, 9.6, 0.6) + wisp(49.4, 13.5, 6.4, 0.34) + wisp(34.6, 18.2, 8, 0.4)
    + sprig([[5, 24], [6, 16.6], [9.6, 9.6]], SCRUB, { size: 2.8, leaves: 8, seed: 94, from: 0.3 })
    + sprig([[4, 24], [2.4, 17], [3, 10.6]], SCRUB, { size: 2.6, leaves: 7, seed: 95, from: 0.3 })
    + twig([[4.6, 24], [9, 19], [14, 16.4]], 0.36, 96, 3)
    + dune([[-0.4, 23], [8, 21.8], [18, 21.2], [28, 22.6], [38, 23.6], [50, 25.2], [62, 26.6]], [[62, 26.6], [-0.4, 26.6]], [[19, 21.2], [28, 22.6], [38, 23.6], [47, 24.8], [36, 26.6], [27, 26.6], [23, 24]], 97, 'ar1', 4)
    + fill(line(blob(29, 22.9, 4.4, 0.4, roll, 0.12, 7, 0.25), true), SAND[3], 0.4)
    + mouse(sits, 0.82, 98, 'ar3')
    + tuft(13.4, 21.6, 8.6, 6, STRAW, 99, -1.4, 1.3, true)
    + stone(9.4, 22.6, 1, roll)
    + dune([[27, 26.6], [37, 25.2], [46, 24.9], [56, 25.8], [65, 26.6]], [[65, 26.6], [27, 26.6]], null, 100, 'ar2', 3)
    + tuft(43, 25.2, 5, 5, STRAW, 101, -1.3, 1.2, true)
    + stone(49.6, 25.4, 0.7, roll)
    + tuft(55, 25.9, 3, 3, STRAW, 102, -1.2, 1)
    + tuft(61, 26.4, 1.8, 2, STRAW, 103, -1.2, 0.7))
}

export const arrakis = () => ({ emblem: emblem(), left: left(), right: right() })
