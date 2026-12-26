/** Leaves, twigs, berries and grass for the fancy sheets' drawings. No two leaves come out alike: each is cut, bent and shaded by the dice. */
import { dice } from './fancy-dice'
import { INK, PALE, SHADE, blob, curve, draw, drift, fill, flick, inked, line, mix, n, rim, stroke, type Point, type Roll } from './fancy-ink'

/** A kind of leaf: its washes (shadow, body, light), how wide it is for its length, how blunt its base and how drawn-out its tip, and its veins a side. */
export interface Leafage { tones: [string, string, string][]; wide: number; base: number; tip: number; veins: number }

export const OLIVE: Leafage = { tones: [['#525a27', '#87903f', '#b4b56a'], ['#4a5629', '#75843d', '#a1a95c'], ['#62672a', '#979a47', '#bfbd72']], wide: 0.27, base: 0.6, tip: 1.1, veins: 4 }
export const OCHRE: Leafage = { tones: [['#74602a', '#a8924a', '#d0bf80'], ['#6b6a2e', '#9a9a4e', '#c4c283'], ['#80632c', '#b3944c', '#d8c084']], wide: 0.17, base: 0.5, tip: 1, veins: 3 }
export const LIME: Leafage = { tones: [['#84871f', '#bdbd3f', '#dfda72'], ['#748222', '#a8b23b', '#d2d268'], ['#93851f', '#ccb840', '#e6d878']], wide: 0.2, base: 0.5, tip: 0.9, veins: 3 }
export const SAGE: Leafage = { tones: [['#4f6763', '#7f9a92', '#b1c6ba'], ['#48605f', '#718d8b', '#a3bab3']], wide: 0.2, base: 0.55, tip: 0.9, veins: 3 }
export const DRY: Leafage = { tones: [['#8a6128', '#c19a50', '#e2c88a'], ['#7d5526', '#b08542', '#d6b474']], wide: 0.18, base: 0.5, tip: 1, veins: 3 }
const STEM = '#3a2c1f'

/** One leaf growing from (x, y) along `angle`, `l` long. */
export const leaf = (x: number, y: number, angle: number, l: number, kind: Leafage, roll: Roll): string => {
  const [dark, body, light] = kind.tones[Math.floor(roll() * kind.tones.length)]
  const bend = (roll() - 0.5) * 0.42
  // Seen edge-on now and then, so one half almost vanishes.
  const turned = roll() < 0.16 ? (roll() < 0.5 ? 0 : 1) : -1
  const wide = [0, 1].map((side) => l * kind.wide * (0.72 + roll() * 0.56) * (turned === side ? 0.3 : 1))
  const wave = [drift(roll, 5), drift(roll, 5)]
  const [a, b] = [kind.base * (0.85 + roll() * 0.3), kind.tip * (0.85 + roll() * 0.35)]
  const peak = (a / (a + b)) ** a * (b / (a + b)) ** b
  const rib = (t: number): Point => [l * t, bend * l * t * t]
  /** A point `k` of the way from the rib to the edge, on the upper (0) or lower (1) half. */
  const across = (t: number, side: number, k = 1): Point => {
    const slope = 2 * bend * t
    const unit = 1 / Math.hypot(1, slope)
    const w = wide[side] * (t ** a * (1 - t) ** b / peak) * (1 + 0.1 * wave[side](t)) * k * (side ? 1 : -1)
    const [rx, ry] = rib(t)
    return [rx - slope * unit * w, ry + unit * w]
  }
  const steps = 13
  const ts = Array.from({ length: steps + 1 }, (_, i) => { const u = i / steps; return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u) })
  const edge = (side: number, k = 1, from = 0, to = 1): Point[] => ts.filter((t) => t >= from && t <= to).map((t) => across(t, side, k))
  const outline = [...edge(0), ...edge(1).reverse().slice(1, -1)]
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const shade: Point = [SHADE[0] * c + SHADE[1] * s, -SHADE[0] * s + SHADE[1] * c]
  const low = shade[1] > 0 ? 1 : 0
  const thin = 0.03 + l * 0.008
  let veins = ''
  for (const side of [0, 1]) {
    for (let i = 0; i < kind.veins; i++) {
      const t = 0.13 + ((i + roll() * 0.55) * 0.66) / kind.veins
      if (roll() < 0.12) continue
      const [from, via, to] = [rib(t), across(t + 0.07, side, 0.42), across(Math.min(0.94, t + 0.15 + roll() * 0.05), side, 0.62 + roll() * 0.3)]
      veins += `M${n(from[0])} ${n(from[1])}Q${n(via[0])} ${n(via[1])} ${n(to[0])} ${n(to[1])}`
    }
  }
  let scratch = ''
  const start = 0.14 + roll() * 0.2
  for (let i = 0; i < 3 + Math.floor(roll() * 4); i++) {
    const t = start + i * 0.05
    const [from, to] = [across(t, low), mix(across(t, low), rib(t + 0.07), 0.3 + roll() * 0.25)]
    scratch += `M${n(from[0])} ${n(from[1])}L${n(to[0])} ${n(to[1])}`
  }
  if (roll() < 0.5) for (let i = 0; i < 3; i++) {
    const t = 0.62 + i * 0.06
    const [from, to] = [across(t, 1 - low), mix(across(t, 1 - low), rib(t + 0.05), 0.4)]
    scratch += `M${n(from[0])} ${n(from[1])}L${n(to[0])} ${n(to[1])}`
  }
  const patch = 0.1 + roll() * 0.3
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle * 57.2958)})">`
    + fill(line(outline, true), body)
    + fill(line([...ts.map(rib), ...edge(low).reverse()], true), dark, 0.5 + roll() * 0.2)
    + fill(line([...edge(1 - low, 0.22, 0.08, 0.8), ...edge(1 - low, 0.86, 0.08, 0.8).reverse()], true), light, 0.45 + roll() * 0.35)
    + fill(line([...edge(low, 1, patch, patch + 0.3), ...edge(low, 0.35, patch, patch + 0.3).reverse()], true), dark, 0.45)
    + draw(veins, thin, PALE) + draw(line(ts.filter((t) => t < 0.93).map(rib)), thin * 1.7, PALE)
    + draw(scratch, thin * 0.85)
    + rim(outline, thin * 1.9, roll, shade)
    + '</g>'
}

/** A twig through `pts` with leaves by turns on either side (or in pairs), biggest in the middle. */
export const sprig = (pts: Point[], kind: Leafage, o: { size: number; leaves: number; seed: number; thick?: number; pairs?: boolean; spread?: number; from?: number; bare?: boolean }): string => {
  const roll = dice(o.seed)
  const spine = curve(pts, 12)
  const last = spine.length - 1
  const thick = o.thick ?? 0.12 + o.size * 0.05
  const knot = drift(roll, 9)
  const from = o.from ?? 0.1
  let stems = inked(spine, (t) => thick * (1 - 0.7 * t) * (1 + 0.22 * knot(t)), STEM)
  let leaves = ''
  for (let i = 0; i < o.leaves; i++) {
    const t = from + (0.97 - from) * ((i + (roll() - 0.5) * 0.6 + 0.3) / o.leaves)
    const k = Math.min(last - 1, Math.max(1, Math.round(t * last)))
    const [x, y] = spine[k]
    const along = Math.atan2(spine[k + 1][1] - spine[k - 1][1], spine[k + 1][0] - spine[k - 1][0])
    for (const side of o.pairs ? [1, -1] : [i % 2 ? 1 : -1]) {
      if (roll() < 0.07) continue
      const l = o.size * (0.42 + 0.62 * Math.sin(Math.PI * (0.16 + t * 0.74))) * (0.7 + roll() * 0.6)
      const lean = along + side * ((o.spread ?? 0.8) + (roll() - 0.5) * 0.5)
      const stalk = l * (0.06 + roll() * 0.14)
      const [fx, fy] = [x + Math.cos(lean) * stalk, y + Math.sin(lean) * stalk]
      stems += draw(`M${n(x)} ${n(y)}L${n(fx)} ${n(fy)}`, thick * 0.5, STEM)
      leaves += leaf(fx, fy, lean - side * (0.05 + roll() * 0.3), l, kind, roll)
    }
  }
  const [a, b] = [spine[last - 2], spine[last]]
  return stems + leaves + (o.bare ? '' : leaf(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]) + (roll() - 0.5) * 0.3, o.size * (0.7 + roll() * 0.3), kind, roll))
}

/** A white berry: never quite round, shaded underneath, with the dark star where its flower was. */
export const berry = (x: number, y: number, r: number, roll: Roll): string => {
  const shape = blob(x, y, r, r, roll, 0, 7, 0.07)
  const arc = (cx: number, cy: number, rad: number): Point[] => Array.from({ length: 11 }, (_, i): Point => { const a = -0.75 + i * 0.33; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad] })
  const eye = 0.4 + roll() * 1.5
  const star = blob(x + Math.cos(eye) * r * 0.52, y + Math.sin(eye) * r * 0.52, r * 0.2, r * 0.13, roll, eye + 1.57, 5, 0.4)
  return fill(line(shape, true), '#f8f5ec')
    + fill(line([...arc(x, y, r * 0.97), ...arc(x - r * 0.3, y - r * 0.34, r * 0.97).reverse()], true), '#8b8794', 0.6)
    + fill(line([...arc(x, y, r * 0.97), ...arc(x - r * 0.13, y - r * 0.15, r * 0.97).reverse()], true), '#5d5866', 0.4)
    + fill(line(star, true), INK)
    + rim(shape, 0.05 + r * 0.075, roll)
}

/** Berries on thin stalks from one point: each is how far away and how big. */
export const berries = (x: number, y: number, spots: [dx: number, dy: number, r: number][], seed: number): string => {
  const roll = dice(seed)
  return spots.map(([dx, dy]) => inked(curve([[x, y], [x + dx * 0.5 + dy * 0.14, y + dy * 0.5 - dx * 0.14], [x + dx, y + dy]], 6), flick(0.24, roll), STEM)).join('')
    + spots.map(([dx, dy, r]) => berry(x + dx, y + dy, r, roll)).join('')
}

/** A bare twig that forks, for among the leaves. */
export const twig = (pts: Point[], thick: number, seed: number, forks = 3): string => {
  const roll = dice(seed)
  const spine = curve(pts, 10)
  let out = inked(spine, flick(thick, roll), STEM)
  for (let i = 0; i < forks; i++) {
    const k = Math.floor(spine.length * (0.25 + (i + roll() * 0.6) * (0.6 / forks)))
    const [p, q] = [spine[k], spine[Math.min(spine.length - 1, k + 2)]]
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (i % 2 ? 1 : -1) * (0.5 + roll() * 0.4)
    const l = thick * (7 + roll() * 9)
    out += inked(curve([p, [p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5], [p[0] + Math.cos(a - 0.25) * l, p[1] + Math.sin(a - 0.25) * l]], 5), flick(thick * 0.6, roll), STEM)
  }
  return out
}

/** A tuft of blades from one point, fanning about `lean`; with seed heads if `heads`. */
export const tuft = (x: number, y: number, size: number, count: number, tones: string[], seed: number, lean = -Math.PI / 2, fan = 1.5, heads = false): string => {
  const roll = dice(seed)
  let out = ''
  for (let i = 0; i < count; i++) {
    const across = count > 1 ? i / (count - 1) - 0.5 : 0
    const a = lean + across * fan + (roll() - 0.5) * 0.25
    const l = size * (0.5 + roll() * 0.55) * (1 - Math.abs(across) * 0.5)
    const droop = (a - lean) * (0.5 + roll() * 0.5)
    const blade = curve([[x + (roll() - 0.5) * size * 0.1, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5], [x + Math.cos(a + droop * 0.6) * l, y + Math.sin(a + droop * 0.6) * l + Math.abs(droop) * l * 0.12]], 6)
    out += fill(stroke(blade, flick(size * (0.045 + roll() * 0.035))), tones[Math.floor(roll() * tones.length)]) + draw(line(blade), 0.045 + size * 0.004, INK, 0.85)
    if (!heads || roll() > 0.6) continue
    const [tip, before] = [blade[blade.length - 1], blade[blade.length - 3]]
    const d = Math.atan2(tip[1] - before[1], tip[0] - before[0])
    for (let k = 0; k < 4; k++) {
      const out2 = d + 1.2 * (k % 2 ? 1 : -1)
      const grain = blob(tip[0] - Math.cos(d) * k * size * 0.07 + Math.cos(out2) * size * 0.03, tip[1] - Math.sin(d) * k * size * 0.07 + Math.sin(out2) * size * 0.03, size * 0.055, size * 0.03, roll, d + (k % 2 ? 0.5 : -0.5), 5, 0.15)
      out += fill(line(grain, true), '#d9b663') + rim(grain, 0.045, roll)
    }
  }
  return out
}
