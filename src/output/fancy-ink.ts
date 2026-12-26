/** A pen and a brush for the fancy sheets' drawings: lines that swell and thin like ink from a nib, and washes that pool unevenly like watercolour. Measured in millimetres. */
export type Point = [number, number]
export type Roll = () => number

export const INK = '#2b231b'
export const PALE = '#f4efdc'
/** Where shadows fall: the light comes from the top left. */
export const SHADE: Point = [0.55, 0.83]

/** As few characters as a number needs, since a drawing holds thousands. */
export const n = (v: number): string => {
  const s = v.toFixed(2).replace(/\.?0+$/, '').replace(/^(-?)0\./, '$1.')
  return s === '-0' || s === '-' || s === '' ? '0' : s
}

export const line = (pts: Point[], closed = false): string => `M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}${closed ? 'Z' : ''}`
export const fill = (d: string, colour: string, opacity = 1): string => `<path d="${d}" fill="${colour}"${opacity < 1 ? ` fill-opacity="${n(opacity)}"` : ''}/>`
export const draw = (d: string, width: number, colour = INK, opacity = 1): string =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` stroke-opacity="${n(opacity)}"` : ''}/>`

export const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** Points along a smooth line through every point. */
export const curve = (pts: Point[], per = 8, closed = false): Point[] => {
  const count = pts.length
  const at = (i: number): Point => (closed ? pts[((i % count) + count) % count] : pts[Math.max(0, Math.min(count - 1, i))])
  const out: Point[] = []
  for (let i = 0; i < count - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < per; k++) {
      const u = k / per
      const blend = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * u ** 3)
      out.push([blend(0), blend(1)])
    }
  }
  if (!closed) out.push(pts[count - 1])
  return out
}

/** A value that drifts between -1 and 1 along a line, as a hand does. */
export const drift = (roll: Roll, knots = 6): ((t: number) => number) => {
  const v = Array.from({ length: knots + 2 }, () => roll() * 2 - 1)
  return (t) => {
    const x = Math.max(0, Math.min(0.9999, t)) * knots
    const i = Math.floor(x)
    const u = x - i
    const s = u * u * (3 - 2 * u)
    return v[i] * (1 - s) + v[i + 1] * s
  }
}

/** The way to the right of travel at each point. */
const normals = (pts: Point[], closed: boolean): Point[] => pts.map((_, i) => {
  const a = closed ? pts[(i - 1 + pts.length) % pts.length] : pts[Math.max(0, i - 1)]
  const b = closed ? pts[(i + 1) % pts.length] : pts[Math.min(pts.length - 1, i + 1)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
})

/** The outline of a pen stroke along `pts`, as wide as `width` says from its start (0) to its end (1). */
export const stroke = (pts: Point[], width: (t: number) => number): string => {
  const ns = normals(pts, false)
  const side = (s: 1 | -1): Point[] => pts.map((p, i) => { const w = (width(i / (pts.length - 1)) / 2) * s; return [p[0] + ns[i][0] * w, p[1] + ns[i][1] * w] })
  return line([...side(1), ...side(-1).reverse()], true)
}

/** A nib that lands, presses and lifts. */
export const nib = (w: number, roll?: Roll, lift = 0.22): ((t: number) => number) => {
  const d = roll ? drift(roll, 5) : () => 0
  return (t) => w * (lift + (1 - lift) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.55) * (1 + 0.3 * d(t))
}

/** A nib that presses at the start and trails away. */
export const flick = (w: number, roll?: Roll): ((t: number) => number) => {
  const d = roll ? drift(roll, 4) : () => 0
  return (t) => w * (0.12 + 0.88 * (1 - t) ** 0.8) * Math.min(1, 0.4 + t * 8) * (1 + 0.25 * d(t))
}

export const inked = (pts: Point[], width: (t: number) => number, colour = INK): string => fill(stroke(pts, width), colour)

/** The inked edge of a closed shape, heavier on the side away from the light. */
export const rim = (pts: Point[], w: number, roll: Roll, shade: Point = SHADE, colour = INK): string => {
  let area = 0
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1] })
  const out = area > 0 ? -1 : 1
  const ns = normals(pts, true)
  const d = drift(roll, Math.max(4, Math.round(pts.length / 5)))
  const ring = (s: number): Point[] => pts.map((p, i) => {
    const o: Point = [ns[i][0] * out, ns[i][1] * out]
    const wide = w * (0.5 + 1.15 * Math.max(0, o[0] * shade[0] + o[1] * shade[1])) * (1 + 0.32 * d(i / pts.length))
    return [p[0] + o[0] * wide * s, p[1] + o[1] * wide * s]
  })
  return fill(line(ring(0.6), true) + line(ring(-0.4).reverse(), true), colour)
}

/** A lumpy round patch. */
export const blob = (x: number, y: number, rx: number, ry: number, roll: Roll, turn = 0, lumps = 7, rough = 0.25): Point[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const knots = Array.from({ length: lumps }, (_, i): Point => {
    const a = ((i + (roll() - 0.5) * 0.5) / lumps) * Math.PI * 2
    const r = 1 - rough + roll() * rough * 2
    const [u, v] = [Math.cos(a) * rx * r, Math.sin(a) * ry * r]
    return [x + u * c - v * s, y + u * s + v * c]
  })
  return curve(knots, 5, true)
}

/** Paint that stays inside a shape. */
export const within = (id: string, shape: string, paint: string): string => `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${paint}</g>`

/** Uneven pools of colour across a box, to break up a flat wash. */
export const pools = (box: [x: number, y: number, w: number, h: number], colours: string[], count: number, roll: Roll, opacity = 0.2, size = 0.22): string => {
  let out = ''
  for (let i = 0; i < count; i++) {
    const r = Math.max(box[2], box[3]) * size * (0.5 + roll())
    out += fill(line(blob(box[0] + roll() * box[2], box[1] + roll() * box[3], r, r * (0.5 + roll() * 0.6), roll, roll() * 3, 6, 0.35), true), colours[Math.floor(roll() * colours.length)], opacity * (0.6 + roll() * 0.8))
  }
  return out
}

/** A wash laid twice, the second pass smaller, so its tone steps down towards the edge as wet paint does. */
export const wash = (pts: Point[], colour: string, opacity: number, roll: Roll): string => {
  const [cx, cy] = pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length], [0, 0])
  const d = drift(roll, 7)
  const inner = pts.map((p, i): Point => { const k = 0.74 + 0.14 * d(i / pts.length); return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k] })
  return fill(line(pts, true), colour, opacity * 0.6) + fill(line(inner, true), colour, opacity * 0.55)
}

/** Moves, turns, scales and mirrors a drawing made around its own origin. */
export const place = (x: number, y: number, turn = 0, size = 1, flip = false) => (p: Point): Point => {
  const [px, py] = [(flip ? -p[0] : p[0]) * size, p[1] * size]
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [x + px * c - py * s, y + px * s + py * c]
}

/** Short parallel strokes between two points, each reaching `reach` away: the path of them. */
export const hatch = (a: Point, b: Point, count: number, reach: Point, roll: Roll): string => {
  let d = ''
  for (let i = 0; i < count; i++) {
    const [x, y] = mix(a, b, (i + roll() * 0.5) / count)
    const k = 0.6 + roll() * 0.7
    d += `M${n(x)} ${n(y)}l${n(reach[0] * k)} ${n(reach[1] * k)}`
  }
  return d
}

/** Dots of scattered grit around a point: the path of them, to be drawn with round ends. */
export const grit = (x: number, y: number, w: number, h: number, count: number, roll: Roll): string => {
  let d = ''
  for (let i = 0; i < count; i++) d += `M${n(x + (roll() - 0.5) * w)} ${n(y + (roll() - 0.5) * h)}h.01`
  return d
}

export const svg = (w: number, h: number, body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${body}</svg>`
