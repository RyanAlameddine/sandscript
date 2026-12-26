/** The "Dune" sheet's drawings, after the desert of the films: a sandworm's open mouth towering over a lone Fremen beside the title, and along the foot one landscape that passes behind the seal, which stands in it as a low sun in haze: an ornithopter over Arrakeen and a thumper set on one side, the worm it calls, ridden, under two moons on the other. */
import { dice } from './fancy-dice'
import { INK, blob, curve, draw, drift, fill, flick, grit, inked, line, n, nib, place, pools, rim, within, type Point, type Roll } from './fancy-ink'

/** Sand, the worm's hide, dust in the air and far rock: each from sunlit to deep shade. */
const SAND = ['#f3dcab', '#dcb47c', '#a8764a', '#6c462a']
const HIDE = ['#d6c09c', '#9d866a', '#5f4b3b', '#2b211b']
const DUST = ['#efdcb6', '#d3b88c', '#ad8c64']
const ROCK = ['#cfb590', '#a98d6e', '#7d6550']
/** Cloth and metal against the light, and the orange of spice. */
const DARK = '#2e2621'
const SPICE = '#c8651b'
type Placer = (p: Point) => Point
/** Where the light comes from: 1 from the left, -1 from the right. */
type Light = 1 | -1
/** The way the light travels. */
const rays = (lit: Light): Point => [0.55 * lit, 0.83]

/** A colour between those of `set`, from its first (0) to its last (1). */
const tone = (set: string[], t: number): string => {
  const x = Math.max(0, Math.min(0.9999, t)) * (set.length - 1)
  const [a, b, u] = [set[Math.floor(x)], set[Math.floor(x) + 1], x - Math.floor(x)]
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('')
}

/** Haze: a soft round glow that fades to nothing at its edge. */
const glow = (id: string, x: number, y: number, rx: number, ry: number, colour: string, opacity: number): string =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(x)}" cy="${n(y)}" r="${n(rx)}" gradientTransform="translate(0 ${n(y * (1 - ry / rx))}) scale(1 ${n(ry / rx)})">`
  + `<stop offset="0" stop-color="${colour}" stop-opacity="${n(opacity)}"/><stop offset=".55" stop-color="${colour}" stop-opacity="${n(opacity * 0.5)}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`
  + `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#${id})"/>`

/** Paints that thin away to nothing: haze, thick in the middle of whatever it fills, in the three shades of dust, and falling sand, thick at the top. */
const PAINTS = DUST.map((c, i) => `<radialGradient id="puff${i}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".55" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')
  + `<linearGradient id="sheet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SAND[0]}" stop-opacity=".95"/><stop offset=".55" stop-color="${SAND[1]}" stop-opacity=".7"/><stop offset="1" stop-color="${SAND[1]}" stop-opacity="0"/></linearGradient>`
const puff = (x: number, y: number, rx: number, ry: number, shade: number, opacity: number): string => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#puff${shade})" fill-opacity="${n(opacity)}"/>`
/** A drawing `w` wide whose left edge is at `x`. */
const svg = (x: number, w: number, h: number, body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} ${h}" width="${w}mm" height="${h}mm">${PAINTS}${body}</svg>`

/** Sand pouring off something in a sheet: dense where it leaves, ragged and thin where it lands, streaked by its fall. */
const sheet = (x: number, y: number, w: number, h: number, roll: Roll): string => {
  const hem = Array.from({ length: 7 }, (_, i): Point => [x + w * (1.1 - i * 0.2), y + h * (0.75 + roll() * 0.25)])
  let streaks = ''
  for (let i = 0; i < w * 2.2; i++) { const at = x + roll() * w; streaks += `M${n(at)} ${n(y + roll() * h * 0.3)}l${n((roll() - 0.5) * 0.3)} ${n(h * (0.3 + roll() * 0.3))}` }
  return fill(line([[x, y], [x + w, y], ...hem], true), 'url(#sheet)') + draw(streaks, 0.08, SAND[2], 0.4)
}

/** Dust thrown up, each billow given as [x, y, r]: washed in over a soft haze, one in front of another, and drawn with a brown pen on the side the light strikes. */
const dust = (lumps: [x: number, y: number, r: number][], roll: Roll, lit: Light, opacity = 0.85): string => lumps.map(([x, y, r]) => {
  // A billow is a cluster of smaller swellings, leaning with the wind; only its sunward edges take the pen.
  let out = puff(x, y + r * 0.2, r * 1.9, r * 1.3, 1, opacity * 0.75)
  for (let i = 0; i < 5; i++) {
    const a = -1.57 - lit * 0.5 + (i - 2) * 0.62 + (roll() - 0.5) * 0.3
    const [cx, cy, k] = [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.45, r * (0.42 + roll() * 0.22)]
    const shape = blob(cx, cy, k, k * 0.9, roll, 0, 8, 0.1)
    out += fill(line(shape, true), DUST[1], opacity * 0.55) + puff(cx - lit * k * 0.25, cy - k * 0.25, k * 0.9, k * 0.8, 0, opacity * 0.8)
      + inked(lit > 0 ? shape.slice(20, 35) : [...shape.slice(26), ...shape.slice(0, 1)], nib(0.07 + k * 0.03, roll, 0.05), '#8d7054')
  }
  return out
}).join('')

/** A dune between its crest and its foot. A knife-edged ridge may run down from the crest towards us: `shadow` is the rest of the outline of the sand beyond it, which the light does not reach. */
const dune = (id: string, crest: Point[], foot: Point[], ridge: Point[] | null, shadow: Point[], seed: number, lit: Light, ripples = 5): string => {
  const roll = dice(seed)
  const top = curve(crest, 10)
  const shape = line([...top, ...curve(foot, 6)], true)
  const edge = ridge ? curve(ridge, 8) : []
  const xs = top.map((p) => p[0])
  const ys = top.map((p) => p[1])
  const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), 26 - Math.min(...ys)]
  let lines = ''
  for (let i = 1; i <= ripples; i++) {
    const drop = i * (0.55 + roll() * 0.4)
    const a = Math.floor(roll() * top.length * 0.6)
    const b = Math.min(top.length, a + Math.floor(top.length * (0.15 + roll() * 0.3)))
    const wob = drift(roll, 6)
    lines += line(top.slice(a, b).map(([x, y], k): Point => [x + lit * drop * 0.8, y + drop + 0.2 * wob(k / (b - a))]))
  }
  return fill(shape, SAND[1])
    + within(id, shape,
      pools(box, [SAND[0], SAND[0], SAND[2]], 9, roll, 0.4, 0.1)
      + fill(line(top.map(([x, y]): Point => [x, y + 0.9]).concat(top.slice().reverse()), true), SAND[0], 0.55)
      + draw(lines, 0.1, SAND[2], 0.6)
      + (ridge ? fill(line([...edge, ...shadow], true), SAND[2], 0.92) + fill(line([...edge, ...edge.map(([x, y]): Point => [x + lit * 2.2, y + 0.5]).reverse()], true), SAND[3], 0.4) : ''))
    + inked(top, nib(0.22, roll, 0.1))
    + (ridge ? draw(edge.filter((_, i) => i % 2 === 1).map(([x, y]) => `M${n(x + lit * 0.25)} ${n(y + 0.1)}l${n(lit * (0.7 + roll() * 0.9))} ${n(0.25 + roll() * 0.3)}`).join(''), 0.09, SAND[3], 0.7) + inked(edge, flick(0.24, roll)) : '')
}

/** Sand the wind lifts off a crest, towards `wind`. */
const spindrift = (x: number, y: number, l: number, wind: Light, roll: Roll): string => {
  let out = ''
  for (let i = 0; i < 4; i++) { const [k, up] = [0.5 + roll() * 0.6, roll() * 0.9]; out += inked(curve([[x, y - i * 0.1], [x + wind * l * k * 0.5, y - 0.35 - up * 0.5], [x + wind * l * k, y - 0.3 - up]], 5), flick(0.34, roll), SAND[i % 2]) }
  return out
}

/** A sandworm along `pts`, tail first, as thick as a small hill: `girth` is half its width from tail to head, and `turn` is how far its tail and its head face us (0 side on, 1 head on). Rings of cracked plate; an open mouth, round, lined with row on row of thin teeth that lean in towards the throat. `top` says which flank is uppermost. Returns the drawing, and where a place on its back is (0 tail, 1 head). */
const worm = (id: string, pts: Point[], girth: number[], turn: [number, number], seed: number, top: 1 | -1, lit: Light): [string, (t: number) => Point] => {
  const roll = dice(seed)
  const light = rays(lit)
  const spine = curve(pts, 14)
  const last = spine.length - 1
  const size = (t: number): number => { const x = t * (girth.length - 1); const i = Math.min(girth.length - 2, Math.floor(x)); const u = x - i; const s = u * u * (3 - 2 * u); return girth[i] * (1 - s) + girth[i + 1] * s }
  // Plates of uneven length: each widens a little to its edge, which stands proud of the next.
  const rings: number[] = []
  for (let i = 2; i < last - 1; i += 2 + Math.floor(roll() * roll() * 8)) rings.push(i)
  const frames = spine.map((c, i) => {
    const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(last, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const along: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    const t = i / last
    const next = rings.findIndex((r) => r >= i)
    const [from, to] = [next > 0 ? rings[next - 1] : next === 0 ? 0 : rings[rings.length - 1], next >= 0 ? rings[next] : last]
    return { c, along, side: [-along[1], along[0]] as Point, w: size(t) * (0.975 + 0.05 * ((i - from) / Math.max(1, to - from))), tilt: turn[0] + (turn[1] - turn[0]) * t * t * (3 - 2 * t) }
  })
  type Frame = (typeof frames)[number]
  /** A point on the worm's near side: `s` runs across it from flank (-1) to flank (1), and `back` slides it towards the tail. */
  const skin = (f: Frame, s: number, back = 0): Point => {
    const bulge = -Math.sqrt(Math.max(0, 1 - s * s)) * f.tilt - back
    return [f.c[0] + (f.side[0] * s + f.along[0] * bulge) * f.w, f.c[1] + (f.side[1] * s + f.along[1] * bulge) * f.w]
  }
  const across = (f: Frame, from = -1, to = 1, back = 0, steps = 16): Point[] => Array.from({ length: steps + 1 }, (_, i) => skin(f, from + ((to - from) * i) / steps, back))
  const head = frames[last]
  const body = [...frames.map((f) => skin(f, -1)), ...across(head).slice(1, -1), ...frames.map((f) => skin(f, 1)).reverse()]
  /** A band along the body between two heights: 1 is its upper edge and -1 its lower. */
  const strip = (a: number, b: number): string => { const wob = drift(roll, 9); return line([...frames.map((f, i) => skin(f, top * (a + 0.08 * wob(i / last)))), ...frames.map((f) => skin(f, top * b)).reverse()], true) }

  // Each plate ends in a chipped edge, with wrinkles round the body between; cracks wander along it, as in dried mud.
  let plates = ''
  let wrinkles = ''
  let cracks = ''
  const threads = Array.from({ length: 16 }, () => -0.97 + roll() * 1.94)
  frames.forEach((f, i) => {
    if (rings.includes(i)) {
      const chip = drift(roll, 10)
      const deep = roll() < 0.4 ? 1 : 0.5
      const edge = Array.from({ length: 25 }, (_, k): Point => skin(f, -1 + k / 12, 0.03 * chip(k / 24)))
      plates += fill(line([...edge, ...across(f, -1, 1, 0.05 + 0.06 * deep).reverse()], true), HIDE[3], 0.42 * deep)
        + draw(line(across(f, top * 0.1, top * 0.93, -0.05, 8)), 0.14 * deep, HIDE[0], 0.8)
        + inked(edge, (u) => deep * (0.08 + 0.22 * (0.5 - top * (u - 0.5))))
    } else if (roll() < 0.6) {
      const a = -1 + roll() * 1.3
      wrinkles += line(across(f, a, Math.min(1, a + 0.3 + roll() * 0.8), 0, 6))
    }
    if (i < last) threads.forEach((s, k) => {
      const to = Math.max(-0.98, Math.min(0.98, s + (roll() - 0.5) * 0.12))
      const [p, q] = [skin(f, s), skin(frames[i + 1], to)]
      if (roll() < 0.72) cracks += `M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}`
      threads[k] = roll() < 0.12 ? -0.97 + roll() * 1.94 : to
    })
  })

  /** A point in the mouth: `r` from its middle (0) to the lip (1), `a` around, `deep` down the throat. */
  const maw = (r: number, a: number, deep = 0): Point => {
    const [u, v] = [Math.cos(a) * r, Math.sin(a) * r * head.tilt - deep * Math.sqrt(1 - head.tilt ** 2)]
    return [head.c[0] + (head.side[0] * u + head.along[0] * v) * head.w, head.c[1] + (head.side[1] * u + head.along[1] * v) * head.w]
  }
  const lumps = drift(roll, 14)
  /** The lip's outer edge is uneven. */
  const out = (a: number): number => 1.07 + 0.035 * lumps((((a / (Math.PI * 2)) % 1) + 1) % 1)
  const round = (r: number, deep: number): Point[] => Array.from({ length: 72 }, (_, i) => maw(r || out((i / 72) * Math.PI * 2), (i / 72) * Math.PI * 2, deep))
  /** How far a place round the mouth is turned from the light: -1 faces it. */
  const away = (a: number): number => { const p = maw(1, a); const l = Math.hypot(p[0] - head.c[0], p[1] - head.c[1]) || 1; return ((p[0] - head.c[0]) * light[0] + (p[1] - head.c[1]) * light[1]) / l }
  // The lip, a thick ring of hide: its outside is lit where it faces the light, its inner wall where it faces away.
  let lip = ''
  for (let i = 0; i < 72; i++) {
    const [a, b] = [(i / 72) * Math.PI * 2, ((i + 1.15) / 72) * Math.PI * 2]
    const d = away((a + b) / 2)
    lip += fill(line([maw(out(a), a, -0.04), maw(out(b), b, -0.04), maw(0.86, b, 0.03), maw(0.86, a, 0.03)], true), tone(HIDE, 0.42 + 0.4 * d))
      + fill(line([maw(0.87, a, 0.03), maw(0.87, b, 0.03), maw(0.78, b, 0.12), maw(0.78, a, 0.12)], true), tone(HIDE, 0.72 - 0.26 * d))
  }
  let chaps = ''
  for (let i = 0; i < 110; i++) { const a = roll() * Math.PI * 2; const [p, q] = [maw(0.87 + roll() * 0.06, a, 0.02), maw(0.97 + roll() * 0.08, a + (roll() - 0.5) * 0.07, -0.03)]; chaps += `M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}` }
  // Teeth, deepest row first: needles that lean round as they reach inward. Those across the mouth from the light catch it.
  let teeth = ''
  for (const [from, to, deep, count, pale, dim] of [[0.34, 0.1, 0.36, 60, '#8a7560', '#46372c'], [0.5, 0.22, 0.27, 96, '#b39a7c', '#665242'], [0.66, 0.34, 0.17, 140, '#dcc7a4', '#877159'], [0.81, 0.44, 0.08, 210, '#f8f0dc', '#b5a085']] as const) {
    const shades = ['', '', '', '', '']
    for (let i = 0; i < count; i++) {
      const a = ((i + (roll() - 0.5) * 0.5) / count) * Math.PI * 2
      const half = (Math.PI / count) * (0.55 + roll() * 0.25)
      const reach = to + (from - to) * roll() * 0.35
      const lean = 0.05 + roll() * 0.07
      const mid = (from + reach) / 2
      shades[Math.max(0, Math.min(4, Math.floor((0.62 + 0.55 * away(a) + (roll() - 0.5) * 0.3) * 5)))] += line([maw(from, a - half, deep), maw(mid, a - half * 0.5 + lean * 0.4, deep + 0.04), maw(reach, a + lean, deep + 0.09), maw(mid, a + half * 0.5 + lean * 0.4, deep + 0.04), maw(from, a + half, deep)], true)
    }
    teeth += shades.map((d, k) => fill(d, tone([dim, pale], k / 4))).join('')
  }
  const back = (t: number): Point => skin(frames[Math.round(Math.max(0, Math.min(1, t)) * last)], top)

  return [fill(line(body, true), HIDE[1])
    + within(id, line(body, true),
      fill(strip(1, 0.2), HIDE[0], 0.5) + fill(strip(0.92, 0.5), HIDE[0], 0.45)
      + fill(strip(-0.05, -1), HIDE[2], 0.6) + fill(strip(-0.5, -1), HIDE[3], 0.55) + fill(strip(-0.86, -1), SAND[2], 0.4)
      + pools([Math.min(...body.map((p) => p[0])), Math.min(...body.map((p) => p[1])), 30, 20], [HIDE[2], '#8a6a4a'], 10, roll, 0.14, 0.1)
      + draw(wrinkles, 0.07, HIDE[3], 0.55) + draw(cracks, 0.07, HIDE[3], 0.55) + plates)
    + rim(body, 0.3, roll, light)
    + fill(line(round(0, -0.04), true), HIDE[1]) + lip
    + draw(chaps, 0.08, HIDE[3], 0.65)
    + rim(round(0, -0.04), 0.3, roll, light)
    + fill(line(round(0.79, 0.12), true), '#2a1c15') + fill(line(round(0.5, 0.26), true), '#4a2414', 0.6) + fill(line(round(0.22, 0.38), true), '#120a08')
    + teeth
    + draw(line(round(0.8, 0.1), true), 0.12, INK, 0.7), back]
}

/** A Fremen far off, seen from behind: hooded, the cloak streaming out to the right, ten high with the feet at the origin. `hook` puts a maker hook in the hand, planted like a staff. */
const fremen = (at: Placer, size: number, seed: number, hook = false): string => {
  const roll = dice(seed)
  const through = (pts: Point[], per = 5, closed = false): Point[] => curve(pts, per, closed).map(at)
  const cloak = through([[-1.5, -7.9], [-0.2, -8.3], [1.4, -7.9], [2, -6.6], [2.6, -5], [3.7, -3.7], [5.3, -2.8], [6.6, -2.6], [5.3, -1.8], [3.9, -1.6], [2.7, -1], [1.6, -1.4], [0.4, -1.1], [-0.8, -1.5], [-1.6, -1.2], [-1.9, -3.5], [-2, -6]], 5, true)
  const hood = through([[-0.9, -8.3], [-1, -9.2], [-0.5, -9.9], [0.3, -10], [0.9, -9.4], [1, -8.5], [0.5, -7.9], [-0.4, -7.8]], 4, true)
  const legs = line([[-1.2, -1.6], [-0.3, -1.6], [-0.3, 0], [-1.35, 0]].map((p) => at(p as Point)), true) + line([[0.3, -1.6], [1.2, -1.6], [1.4, 0], [0.4, 0]].map((p) => at(p as Point)), true)
  const folds = [[[0.8, -7.4], [1.7, -5], [3.4, -3.1], [5.4, -2.5]], [[-0.2, -7.6], [0.3, -4.5], [1.4, -2]], [[-1.1, -7], [-1.2, -4], [-1, -1.8]], [[1.4, -5.6], [2.3, -3.6], [3.6, -2.2]]].map((f) => line(through(f as Point[]))).join('')
  const staff = hook ? draw(line(through([[-2.9, 0.3], [-2.7, -6], [-2.5, -11.4], [-2.2, -12.2], [-1.5, -12.3], [-1.2, -11.6]], 4)), 0.3 * size, DARK) + draw(line(through([[-1.5, -7.3], [-2.2, -6.6], [-2.7, -6.2]])), 0.5 * size, DARK) : ''
  return staff + fill(legs, DARK) + fill(line(cloak, true), '#3d3129') + draw(folds, 0.14 * size, '#74604d', 0.9) + rim(cloak, 0.16 * size, roll)
    + fill(line(hood, true), DARK)
    + draw(line(through([[-0.95, -9.4], [-1, -8.5], [-1.5, -7.8], [-2, -6], [-1.9, -3.5], [-1.65, -1.4]])), 0.2 * size, SAND[0], 0.85)
}

/** A thumper staked in the sand at the origin, six high: a clockwork drum, and above it the weight that pounds. The sand shivers in rings around it. */
const thumper = (at: Placer, size: number, seed: number, lit: Light): string => {
  const roll = dice(seed)
  const box = (x: number, y0: number, y1: number): Point[] => ([[-x, y0], [x, y0], [x, y1], [-x, y1]] as Point[]).map(at)
  const side = (x: number, y0: number, y1: number, k: number): Point[] => ([[x * lit, y0], [x * lit * k, y0], [x * lit * k, y1], [x * lit, y1]] as Point[]).map(at)
  const rings = (drop: number): string => [[1.5, 0.25], [2.5, 0.1], [3.6, 0.3]].map(([r, from]) => line(Array.from({ length: 21 }, (_, i): Point => { const a = (from + (i / 20) * 0.85) * Math.PI * 2; return at([Math.cos(a) * r, 0.25 + drop + Math.sin(a) * r * 0.24]) }))).join('')
  const bands = [-1.1, -1.8, -2.5].map((y) => line([at([-0.56, y]), at([0.56, y])])).join('')
  const [drum, cap, weight] = [box(0.56, -3, -0.35), box(0.74, -3.3, -2.95), box(0.66, -5.35, -4.45)]
  const lamp = at([0.05 * lit, -2.15])
  return draw(rings(0), 0.2 * size, SAND[3], 0.55) + draw(rings(0.16), 0.12 * size, SAND[0], 0.8)
    + fill(line([[-0.2, -0.5], [0.2, -0.5], [0, 0.5]].map((p) => at(p as Point)), true), DARK)
    + fill(line(box(0.13, -4.5, -3.2), true), '#9c8a72') + draw(line([at([0.13, -4.5]), at([0.13, -3.2])]), 0.1 * size)
    + fill(line(drum, true), '#5a4d42') + fill(line(side(-0.56, -3, -0.35, 0.35), true), '#b39c7c', 0.85) + fill(line(side(0.56, -3, -0.35, 0.5), true), DARK, 0.6)
    + draw(bands, 0.1 * size) + rim(drum, 0.18 * size, roll, rays(lit))
    + fill(line(cap, true), '#7d6c5a') + rim(cap, 0.14 * size, roll, rays(lit))
    + fill(line(weight, true), '#40362f') + fill(line(side(-0.66, -5.35, -4.45, 0.4), true), '#a8937a', 0.8) + rim(weight, 0.18 * size, roll, rays(lit))
    + draw(line(curve([[-0.36, -5.4], [-0.3, -6], [0.3, -6], [0.36, -5.4]], 4).map(at)), 0.16 * size)
    + fill(line(blob(lamp[0], lamp[1], 0.2 * size, 0.2 * size, roll, 0, 6, 0.05), true), SPICE)
}

/** An ornithopter coming on, seen from ahead and a little above: a bulbous glazed head, a long thin tail trailing away behind, and four long straight blades spread to either side like a dragonfly's wings, in pairs. Its wings span about twenty-three. */
const thopter = (at: Placer, size: number, seed: number): string => {
  const roll = dice(seed)
  /** The craft's own length, breadth and height, as the eye has them. */
  const see = (x: number, y: number, z: number): Point => at([x * 0.4 - y * 0.94, x * 0.3 + y * 0.06 - z * 0.95])
  const among = (list: number[][], x: number): number => { const i = Math.max(1, list.findIndex(([at]) => at >= x)); const [a, b] = [list[i - 1], list[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) }
  // The hull's top, its belly and half its breadth, from tail to nose.
  const roof = [[-13, 0.45], [-9, 0.5], [-5, 0.7], [-2.5, 1.2], [-0.8, 2], [1.4, 2.4], [3.6, 2.2], [5.3, 1.5], [6.4, 0.4]]
  const belly = [[-13, 0.35], [-9, 0.1], [-5, -0.1], [-2.5, -0.8], [0, -1.4], [2.6, -1.6], [4.9, -1.3], [6.1, -0.6], [6.4, -0.1]]
  const beam = [[-13, 0.1], [-6, 0.28], [-2.5, 1], [1, 1.75], [4.2, 1.8], [5.8, 1.2], [6.4, 0.3]]
  /** The hull is a row of hoops; this is a point on the hoop at `x`, `a` round from its left side over the top, on a hull `fat` wider all round. */
  const hoop = (x: number, a: number, fat = 0): Point => { const [up, down] = [among(roof, x), among(belly, x)]; return see(x, Math.cos(a) * (among(beam, x) + fat), (up + down) / 2 + Math.sin(a) * ((up - down) / 2 + fat)) }
  const xs = Array.from({ length: 78 }, (_, i) => -13 + i * 0.25)
  const hoops = (from: number, to: number, fat = 0): string => xs.filter((x) => x >= from && x <= to).map((x) => line(Array.from({ length: 20 }, (_, k) => hoop(x, k * 0.3142, fat)), true)).join('')
  const band = (from: number, to: number, a: number, b: number): string => { const run = xs.filter((x) => x >= from && x <= to); return line([...run.map((x) => hoop(x, a)), ...run.map((x) => hoop(x, b)).reverse()], true) }
  /** One blade from a shoulder: `sweep` is how far it rakes forward, `rise` how high its beat has carried it. */
  const blade = (side: 1 | -1, sweep: number, rise: number): Point[] => {
    const [dx, dy] = [Math.sin(sweep), side * Math.cos(sweep)]
    const edge = (k: 1 | -1): Point[] => Array.from({ length: 13 }, (_, i): Point => {
      const u = i / 12
      const wide = (0.16 + 0.2 * Math.min(1, u * 5)) * (u > 0.92 ? Math.sqrt(1 - ((u - 0.92) / 0.085) ** 2) : 1) * k
      return see(0.8 + dx * 12 * u + dy * wide, side * 1.6 + dy * 12 * u - dx * wide, 1.9 + rise * 12 * u)
    })
    return [...edge(1), ...edge(-1).reverse()]
  }
  const wing = (side: 1 | -1): string => [-0.44, -0.3, 0.12, 0.26].map((sweep, i) => { const b = blade(side, sweep + (roll() - 0.5) * 0.04, [0.17, 0.1, -0.02, -0.09][i]); return fill(line(b, true), DARK) + draw(line(b.slice(1, 12)), 0.07 * size, ROCK[0], 0.8) }).join('')
  return fill(hoops(-13, 6.4, 0.16), INK) + fill(hoops(-13, 3.4), '#574b41')
    + fill(band(-13, 3.4, 0.75, 2.4), '#b9a385', 0.8) + fill(band(-13, 3.4, 3.5, 5.9), DARK, 0.6)
    + wing(1) + wing(-1)
    + fill(hoops(3.4, 6.4), '#27333b')
    + fill(band(3.8, 6, 1.9, 2.6), '#a9c3cc', 0.85) + fill(band(3.9, 5.2, 0.5, 0.9), '#6f8d9a', 0.6)
    + draw([3.4, 4.5, 5.5].map((x) => line(Array.from({ length: 21 }, (_, k) => hoop(x, k * 0.3142)))).join('') + line(xs.filter((x) => x >= 3.4).map((x) => hoop(x, 1.57))) + line(xs.filter((x) => x >= 3.4).map((x) => hoop(x, 0.2))) + line(xs.filter((x) => x >= 3.4).map((x) => hoop(x, 2.94))), 0.09 * size)
    + draw(line([hoop(1.5, 5.3), see(1.2, -1.9, -2.3), see(2.2, -1.8, -2.6)]) + line([hoop(1.5, 4.1), see(1.2, 1.9, -2.3), see(2.2, 1.8, -2.6)]), 0.14 * size)
}

/** Rock a long way off, pale in the haze: everything under a skyline, down to `base`, scored with strata. */
const cliffs = (skyline: Point[], base: number, roll: Roll, lit: Light, opacity = 0.6): string => {
  const d = line([...skyline, [skyline[skyline.length - 1][0], base], [skyline[0][0], base]], true)
  let strata = ''
  skyline.slice(0, -1).forEach(([x, y], i) => {
    const [x1, y1] = skyline[i + 1]
    for (let at = x + 0.3 + roll() * 0.5; at < x1; at += 0.5 + roll() * 0.9) { const top = y + ((y1 - y) * (at - x)) / (x1 - x || 1); strata += `M${n(at)} ${n(top + 0.2)}l${n(-lit * 0.15)} ${n(0.8 + roll() * 1.8)}` }
  })
  return fill(d, ROCK[0], opacity) + draw(strata, 0.12, ROCK[2], opacity * 0.6) + draw(line(skyline), 0.1, ROCK[2], opacity * 0.8)
}

/** Arrakeen: a few slabs with leaning walls, each as big as a hill, those listed first standing behind. Each is [left, right, foot, top, lean]. */
const arrakeen = (slabs: number[][], lit: Light): string => slabs.map(([x0, x1, foot, top, lean]) => {
  const [a, b] = lit > 0 ? [x0, x0 + lean] : [x1, x1 - lean]
  const [c, e] = lit > 0 ? [x1, x1 - lean] : [x0, x0 + lean]
  const w = (x1 - x0) * 0.13
  return fill(line([[x0, foot], [x0 + lean, top], [x1 - lean, top], [x1, foot]], true), ROCK[1])
    + fill(line([[a, foot], [b, top], [b + lit * w, top], [a + lit * (w + lean * 0.5), foot]], true), SAND[0], 0.8)
    + fill(line([[c, foot], [e, top], [e - lit * w * 2.4, top], [c - lit * (w * 2.4 + lean * 0.5), foot]], true), ROCK[2], 0.65)
    + draw(line([[x0 + lean * 0.86, top + 0.5], [x1 - lean * 0.86, top + 0.5]]), 0.1, ROCK[2], 0.7)
    + draw(line([[x0, foot], [x0 + lean, top], [x1 - lean, top], [x1, foot]]), 0.11, '#5d4a3b', 0.8)
}).join('')

/** A moon by day: a pale disc, one side lost in shade, with a few craters. */
const moon = (id: string, x: number, y: number, r: number, tones: [string, string, string], seed: number): string => {
  const roll = dice(seed)
  const ring = (cx: number, cy: number, rad: number): Point[] => Array.from({ length: 40 }, (_, i): Point => [cx + Math.cos(i * 0.15708) * rad, cy + Math.sin(i * 0.15708) * rad])
  const disc = ring(x, y, r)
  let craters = ''
  for (const [a, d, k] of [[3.6, 0.5, 0.17], [2.3, 0.3, 0.1], [4.6, 0.62, 0.09], [1.2, 0.1, 0.13], [3, 0.74, 0.07]]) craters += line(ring(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, k * r * (0.8 + roll() * 0.4)), true)
  // Everything outside a second disc, set towards the light, is the shaded side.
  return fill(line(disc, true), tones[2], 0.75)
    + within(id, line(disc, true), fill(line(ring(x - r * 0.4, y - r * 0.34, r * 1.03), true), tones[0]) + pools([x - r, y - r, r * 1.5, r * 1.5], [tones[1]], 4, roll, 0.4, 0.16) + fill(craters, tones[1], 0.7))
    + draw(line(disc, true), 0.09, '#8a7458', 0.7)
}

const emblem = (): string => {
  const roll = dice(5)
  const [beast] = worm('ew', [[33, 34], [33.4, 24], [30.6, 15.5], [23.6, 11.4], [14.6, 12.9]], [6, 6.6, 7.6, 8.8, 9.6], [0.1, 0.86], 2, 1, -1)
  // The sand lies loose on the page: it thins to a point at either end, and nothing shows below it.
  const crest: Point[] = [[0.3, 27.2], [2.5, 25.5], [5.2, 23.6], [7.4, 23.3], [11, 24.6], [17, 25.5], [26, 25.4], [34, 26], [40, 26.6], [43.7, 27.3]]
  return svg(0, 44, 28,
    within('ea', line([[0, 0], [44, 0], [44, 27.3], ...crest.slice().reverse().map(([x, y]): Point => [x, y + 0.25])], true),
      dust([[38.6, 14.6, 3], [39.4, 19.6, 3.4]], roll, -1, 0.8)
      + sheet(7.5, 20, 4, 6, roll) + sheet(13, 21.5, 5.5, 4.6, roll) + sheet(20.5, 20, 3.4, 6, roll) + sheet(25.5, 19, 3, 7, roll)
      + beast
      + dust([[37.6, 23.6, 3.6], [31, 24.6, 3.2], [24.4, 25, 2.4], [18.6, 25.4, 1.7]], roll, -1, 0.9))
    + dune('ed', crest, [[43.7, 27.3], [39, 27.35], [33, 27.75], [26, 27.5], [19, 27.85], [12, 27.55], [6, 27.8], [2.4, 27.45], [0.3, 27.2]],
      [[6.2, 23.3], [4.6, 24.9], [4.4, 26.4], [5.4, 28.1]], [[0.3, 28.1], [0.3, 27.2], [2.5, 25.5], [5.2, 23.6]], 1, -1, 3)
    + spindrift(6.4, 23.2, 4, -1, roll)
    + fremen(place(6.9, 23.6, 0, 0.3, true), 0.3, 6)
    + draw(grit(22, 26.6, 32, 1.2, 22, roll), 0.16, SAND[3], 0.7) + draw(grit(22, 27.8, 36, 0.3, 14, roll), 0.14, SAND[2], 0.8))
}

const left = (): string => {
  const roll = dice(8)
  return svg(0, 86, 26,
    glow('lh', 86, 24, 46, 16, '#eeb877', 0.5) + glow('lp', 86, 20, 30, 18.5, '#fbeccb', 0.7)
    + cliffs([[33, 21], [37, 18.4], [43, 18], [43.8, 16.6], [52, 16.3], [60, 16], [61, 15], [72, 14.8], [73, 15.6], [86.5, 15.4]], 23, roll, -1)
    + arrakeen([[57, 70, 21.5, 14.4, 2.3], [47, 65, 21.5, 17.5, 2.8], [67, 81, 21.5, 18.4, 2.4]], -1)
    + glow('lm', 62, 21.5, 24, 2.6, DUST[0], 0.95)
    + thopter(place(45.5, 9.6, -0.05, 0.95), 0.95, 81)
    + dune('l1', [[2.5, 26.4], [11, 24.4], [19, 21.6], [26.5, 19.4], [32, 19.7], [41, 21.5], [51, 22.2], [59, 21.5], [68, 20.6], [78, 20.9], [86.5, 20.4]], [[86.5, 26.5], [2.5, 26.5]],
      [[26.5, 19.4], [30.4, 21.6], [30.2, 24], [26.5, 26.6]], [[2.5, 26.6], [2.5, 26.4], [11, 24.4], [19, 21.6]], 82, -1, 5)
    + spindrift(26.3, 19.4, 6, -1, roll)
    + thumper(place(34.5, 20.4, 0.05, 0.95), 0.95, 83, -1)
    + fremen(place(25, 19.9, 0, 0.82, true), 0.82, 84, true)
    + dune('l2', [[31, 26.5], [39, 24.9], [47.5, 23.8], [55, 24.6], [61, 24.3], [70, 23.6], [80, 24], [86.5, 23.4]], [[86.5, 26.5], [31, 26.5]],
      [[47.5, 23.8], [50.4, 25], [49.4, 26.6]], [[31, 26.6], [31, 26.5], [39, 24.9]], 85, -1, 3)
    + draw(grit(48, 25.4, 30, 1.6, 22, roll), 0.16, SAND[3], 0.7))
}

const right = (): string => {
  const roll = dice(9)
  const [beast, back] = worm('rw', [[60, 34], [54.5, 25.5], [46, 19.8], [36, 18], [26, 19.4], [15.5, 17.8]], [5.6, 5.7, 5.8, 6, 6.3, 6.7], [0.1, 0.66], 3, 1, 1)
  const stand = back(0.8)
  return svg(-20, 86, 26,
    glow('rh', -20, 24, 46, 16, '#eeb877', 0.5) + glow('rp', -20, 20, 30, 18.5, '#fbeccb', 0.7)
    + cliffs([[-20.5, 15.4], [-6, 15.6], [8, 16.6], [17, 17.6], [18, 18.8], [24, 19.4], [30, 22]], 23, roll, 1)
    + moon('rm1', 47, 5.4, 3, ['#f8f0dc', '#e2d0ac', '#c4ac8a'], 92) + moon('rm2', 55, 9.4, 1.5, ['#f1eee2', '#cdd2ce', '#a3aeb0'], 93)
    + dune('r0', [[-20.5, 20.4], [-8, 21], [4, 20.3], [20, 21], [40, 21.6], [54, 23.6], [65.5, 26.4]], [[65.5, 26.6], [-20.5, 26.6]], null, [], 96, 1, 3)
    + dust([[41, 11.6, 2.6], [46.5, 12.6, 3.6], [52.5, 14.6, 4.2], [58, 18.4, 3.8], [61.5, 22.4, 2.6]], roll, 1, 0.8)
    + dust([[6.5, 14.6, 2.6], [3, 18, 2.8]], roll, 1, 0.8)
    + beast
    + draw(line([[stand[0] + 0.4, stand[1] - 1.8], back(0.9)]) + line([[stand[0] + 0.4, stand[1] - 1.8], back(0.86)]), 0.09, DARK)
    + fremen(place(stand[0] + 0.6, stand[1] + 0.15, 0.1, 0.3), 0.3, 94)
    // Where it goes under, and the sand it shoulders aside along its flank.
    + dust([[53, 18.6, 3], [57.5, 21.4, 2.4]], roll, 1, 0.85)
    + dune('r2', [[40, 25], [45, 22.6], [50, 20.8], [55, 21.4], [60, 23.6], [65.5, 26.4]], [[65.5, 26.6], [40, 26.6]], [[50, 20.8], [52.6, 23.2], [51.4, 26.7]], [[66, 26.7], [65.5, 26.4], [60, 23.6], [55, 21.4]], 97, 1, 2)
    + dune('r3', [[17, 24], [22, 22], [27, 21.4], [32, 22.4], [37, 21.5], [43, 22.6], [48, 24.4], [51, 26.6]], [[51, 26.7], [17, 26.7]], [[27, 21.4], [29, 23.4], [27.6, 26.7]], [[40, 26.7], [36, 24], [32, 22.4]], 98, 1, 3)
    // The bow wave: sand heaped up and thrown ahead of the mouth.
    + dust([[4.6, 20.4, 2.6], [0, 22.6, 2.2]], roll, 1, 0.85)
    + sheet(9.6, 19.4, 3, 4, roll)
    + dune('r4', [[-4, 25], [2, 22.8], [6.6, 20.2], [9.6, 19], [12.4, 19.8], [16, 21.8], [20, 23.2], [25, 26.6]], [[25, 26.7], [-4, 26.7]], [[9.6, 19], [12, 21.6], [11, 26.7]], [[24, 26.7], [20, 23.2], [16, 21.8], [12.4, 19.8]], 99, 1, 3)
    + spindrift(9.4, 19, 5, -1, roll) + spindrift(7, 20.2, 4, -1, roll)
    + draw(grit(3, 18.6, 9, 4, 22, roll), 0.2, SAND[2], 0.8)
    + dune('r1', [[-20.5, 23.4], [-10, 24], [0, 24.7], [12, 25.2], [30, 25.3], [45, 25.7], [58, 26.2], [65, 26.6]], [[65, 26.7], [-20.5, 26.7]], null, [], 95, 1, 3)
    + draw(grit(22, 26, 40, 1, 20, roll), 0.16, SAND[3], 0.7))
}

export const arrakis = () => ({ emblem: emblem(), left: left(), right: right() })
