import { I, C, O, L, K, circ, range } from '../ink.mjs'
const f = (n) => Math.round(n * 100) / 100, D = Math.PI / 180
let s = 7; export const seed = (n) => { s = n * 7919 + 1 }
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
export const poly = (p, close = true) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + (close ? 'Z' : '')
/** Catmull-Rom sampler over points of any dimension; t in 0..1 */
export const curve = (pts) => { const n = pts.length - 1; return (t) => {
  const u = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(u), n - 1), v = u - i
  const b = pts[i], c = pts[i + 1], a = pts[i - 1] ?? b.map((q, k) => 2 * q - c[k]), d = pts[i + 2] ?? c.map((q, k) => 2 * q - b[k])
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * v + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v * v + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v ** 3)) } }
const N = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
/** Ribbon through [x,y,width]. */
export const rib = (pts, n = 60) => { const c = curve(pts), P = N(n, c)
  const side = (g) => P.map(([x, y, w], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [x - (b[1] - a[1]) / l * w / 2 * g, y + (b[0] - a[0]) / l * w / 2 * g] })
  return poly([...side(1), ...side(-1).reverse()]) }
/** One turned section. prof: [[r,y]...] top to bottom, around axis cx, k = ellipse squash. */
export const turned = (cx, k, prof, o = {}) => {
  const { dark = 0, w = 1.7, step = 1.7, reach = 60, solid = 74, flutes = 0, edge = 1, hi = 1, lines = [] } = o
  const c = curve(prof), at = (t, a) => { const [r, y] = c(t); return [cx + r * Math.sin(a * D), y + k * r * Math.cos(a * D)] }
  const [r0] = c(0), [r1] = c(1), n = 26
  const shape = poly([...N(n, (t) => at(t, -90)), ...N(14, (t) => at(1, -90 + 180 * t)), ...N(n, (t) => at(1 - t, 90)), ...N(14, (t) => at(0, 90 + 180 * t))])
  const band = (a, b, t0 = 0, t1 = 1) => poly([...N(n, (t) => at(t0 + (t1 - t0) * t, a)), ...N(n, (t) => at(t1 - (t1 - t0) * t, b))])
  // tick along the cross-section from angle a (thick) to b (point)
  const tick = (t, a, b, h) => { const P = N(10, (u) => at(t, a + (b - a) * u)); return poly([...P.map(([x, y], i) => [x, y - h / 2 * (1 - i / 10) ** 0.8]), ...P.map(([x, y], i) => [x, y + h / 2 * (1 - i / 10) ** 0.8]).reverse()]) }
  const len = Math.hypot(prof.at(-1)[1] - prof[0][1], 0) || 1, m = Math.max(1, Math.round(len / step))
  let out = `<path d="${shape}" fill="${dark ? '@i' : '@c'}" stroke="@i" stroke-width="${w}"/>`
  const cut = []
  for (let i = 0; i < m; i++) { const t = (i + 0.5) / m
    if (!dark) { cut.push(tick(t, 90, solid - (solid - (90 - reach)) * (0.55 + 0.6 * rnd()), step * 0.95)); if (edge && i % 2) cut.push(tick(t, -90, -90 + 14 + 16 * rnd(), step * 0.6)) }
    else { const g = 90 - reach; cut.push(tick(t, -52, -52 + reach * (0.35 + 0.6 * rnd()), step * 0.62)) } }
  if (!dark) out += I(band(90, solid)) + I(cut.join(''))
  else if (hi) out += C(band(-66, -46, 0.08, 0.92)) + (dark > 1 ? '' : C(cut.join('')))
  for (let i = 1; i < flutes; i++) { const a = -90 + 180 * i / flutes; out += dark ? K(poly(N(n, (t) => at(0.06 + t * 0.88, a)), false), 0.9) : L(poly(N(n, (t) => at(t, a)), false), 0.7 + 0.9 * i / flutes) }
  for (const [t, lw, col] of lines) out += (col ? K : L)(poly(N(20, (u) => at(t, -90 + 180 * u)), false), lw)
  return out }
/** Ellipse at height y */
export const disc = (cx, y, r, k, w = 1.7, fill = '@c') => `<path d="${circ(cx, y, r, r * k)}" fill="${fill}" stroke="@i" stroke-width="${w}"/>`
/** Wrapped hose through [x,y,width]; halo = [[t0,t1]...] where it crosses something */
export const hose = (pts, o = {}) => {
  const { gap = 2.7, w = 1.5, halo = [], lean = 0.35, thick = 0.62, n = 160, dark = 0, from = 0, to = 1, bump = 0, shade = 0, side = 0 } = o
  const c = curve(pts), P = N(n, (t) => c(from + (to - from) * t)); const nr = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
  if (bump) { let q = 0; for (let i = 0; i <= n; i++) { if (i) q += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P[i][3] = q } P.forEach((p) => { p[2] *= 1 + bump * (Math.abs(Math.sin(Math.PI * (p[3] / gap - .5))) ** .6 - .7) }) }
  const off = (g, i0 = 0, i1 = n, e = 0) => P.slice(i0, i1 + 1).map(([x, y, q], j) => { const [u, v] = nr[i0 + j]; return [x + u * g * (q / 2 + e), y + v * g * (q / 2 + e)] })
  let out = halo.map(([a, b]) => C(poly([...off(1, Math.round(a * n), Math.round(b * n), w / 2 + 1.1), ...off(-1, Math.round(a * n), Math.round(b * n), w / 2 + 1.1).reverse()]))).join('')
  out += `<path d="${poly([...off(1), ...off(-1).reverse()])}" fill="${dark ? '@i' : '@c'}" stroke="@i" stroke-width="${w}"/>`
  const lens = [0]; for (let i = 1; i <= n; i++) lens.push(lens[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const at = (d) => { let i = lens.findIndex((l) => l >= d); if (i < 0) i = n; return i }
  let d = ''
  for (let q = gap / 2; q < lens[n]; q += gap) { const i = at(q), [x, y, W] = P[i], [u, v] = nr[i], g = side || (u * 0.45 + v * 0.9 >= 0 ? 1 : -1), tx = v, ty = -u
    const h = gap * (dark ? 0.42 : thick), bow = W * lean, Q = N(8, (t) => { const z = 1 - 2 * t; return [x + u * g * W / 2 * z + tx * bow * (1 - z * z), y + v * g * W / 2 * z + ty * bow * (1 - z * z), h * (dark ? Math.min(1, t * 1.6) * 0.9 : (1 - t * 0.8))] })
    const E = dark ? Q.slice(3) : Q
    d += poly([...E.map(([a, b, e]) => [a - tx * e / 2, b - ty * e / 2]), ...E.map(([a, b, e]) => [a + tx * e / 2, b + ty * e / 2]).reverse()]) }
  if (shade) { const A = P.map(([x, y, W], i) => { const [u, v] = nr[i], z = u * 0.45 + v * 0.9, g = side || Math.max(-1, Math.min(1, z * 5)); return [[x + u * g * W / 2, y + v * g * W / 2], [x + u * g * W * (.5 - shade), y + v * g * W * (.5 - shade)]] }); out += I(poly([...A.map((a) => a[0]), ...A.map((a) => a[1]).reverse()])) }
  return out + (dark ? C(d) : I(d)) }
/** Smoke ribbon: outlined tapering body plus inner flow lines on one side. */
export const smoke = (pts, o = {}) => { const { w = 1.6, flow = [0.25, -0.2], n = 150 } = o
  const c = curve(pts), P = N(n, c), sh = (g) => N(n, (t) => { const i = Math.round(t * n), [x, y, q] = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * q * g, y + (b[0] - a[0]) / l * q * g, 0.1 + 1.6 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .03) / .5)))) ** 0.8 * Math.min(1, q / 5)] })
  return `<path d="${rib(pts, n)}" fill="@c" stroke="@i" stroke-width="${w}"/>` + flow.map((g) => I(rib(sh(g).slice(Math.round(n * 0.03), Math.round(n * 0.53)), 110))).join('') }
/** spiral points, for curls: centre, start radius, end radius, start angle, turns (sign = direction), widths */
export const spiral = (x, y, r0, r1, a0, turns, w0, w1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (a0 + 360 * turns * t) * D, r = r0 + (r1 - r0) * t ** 0.8; return [x + r * Math.cos(a), y + r * Math.sin(a), w0 + (w1 - w0) * t] })
