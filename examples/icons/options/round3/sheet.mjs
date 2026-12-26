// A curled sheet of parchment: a profile curve swept along an axis, lit, occluded and cut as woodcut lines.
const n1 = (n) => Math.round(n * 10) / 10
const D = Math.PI / 180
const rng = (seed) => { let s = seed * 7919 + 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
/** Turtle with changing curvature. segs: [length, k0, k1] in 1/units; returns points {y,z}. */
export const turtle = (y, z, deg, segs, step = 0.5) => {
  const out = [[y, z]]; let a = deg * D
  for (const [len, k0, k1 = k0] of segs) {
    const n = Math.max(2, Math.ceil(len / step)), h = len / n
    for (let i = 0; i < n; i++) { const k = k0 + (k1 - k0) * (i + .5) / n; a += k * h / 2; z += Math.cos(a) * h; y += Math.sin(a) * h; a += k * h / 2; out.push([y, z]) }
  }
  return out
}
/** Spiral segs from radius r0 to r1 over `turns`; sign picks the way it winds. */
export const spiral = (r0, r1, turns, sign = 1) => {
  const segs = [], n = Math.ceil(turns * 12)
  for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * (i + .5) / n; segs.push([r * 2 * Math.PI * turns / n, sign / r]) }
  return segs
}
const smooth = (arr, w) => arr.map((_, i) => { let s = 0, c = 0; for (let j = -w; j <= w; j++) if (arr[i + j] !== undefined) { s += arr[i + j]; c++ } return s / c })
export const sheet = (o) => {
  const { prof, w, yaw = 0, pitch = 0, roll = 0, fit = [50, 50, 100], light = [0.75, 0.5], seed = 3, gap = 2.6, line = 2.2, edge = 2.2, wear = 0.8, tears = [],
    amb = 0.5, occK = 0.75, shK = 0.5, warp = (x, y) => [x, y], bias = () => 0, th = [0.3, 0.6], reach = 16, thick = 0, pow = 1.3, lo = () => 0, hi = () => 1, on = {} , shade, ends = 2 } = o
  let at = [0, 0], scale = 1
  const R = rng(seed), N = prof.length
  const cy = Math.cos(yaw * D), sy = Math.sin(yaw * D), cp = Math.cos(pitch * D), sp = Math.sin(pitch * D), cr = Math.cos(roll * D), sr = Math.sin(roll * D)
  const proj = (x, y, z) => { // yaw about Y, pitch about X, roll on screen
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, X = x1 * cr - y2 * sr, Y = x1 * sr + y2 * cr
    return warp(at[0] + X * scale, at[1] - Y * scale)
  }
  { const c = [0, 1].flatMap((q) => prof.map(([y, z]) => proj((q - .5) * w, y, z))), xs = c.map((q) => q[0]), ys = c.map((q) => q[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); scale = fit[2] / Math.max(x1 - x0, y1 - y0); at = [fit[0] - (x0 + x1) / 2 * scale, fit[1] - (y0 + y1) / 2 * scale] }
  const v = [sp, cp * cy], vl = Math.hypot(...v); v[0] /= vl; v[1] /= vl // viewer in the (y,z) profile plane
  const ll = Math.hypot(...light), l = light.map((q) => q / ll)
  // wear on the two long edges: slow wander, fine nibble, V-shaped tears [s0..1, side, depth, half width]
  const wob = () => { const a = Array.from({ length: N }, () => (R() - .5)); const s1 = smooth(a, 7), s2 = smooth(a, 2); return s1.map((q, i) => (q * 3 + s2[i] * 1.1) * wear) }
  const wl = wob(), wr = wob()
  const eL = prof.map((_, i) => lo(i / (N - 1)) * w + wl[i]), eR = prof.map((_, i) => hi(i / (N - 1)) * w + wr[i])
  for (const [s, side, dep, half] of tears) prof.forEach((_, i) => { const q = 1 - Math.abs(i / (N - 1) - s) / half; if (q > 0) side ? (eR[i] -= dep * q) : (eL[i] += dep * q) })
  const pt = (i, x) => proj(x - w / 2, prof[i][0], prof[i][1])
  const map = (s, t) => { const f = s * (N - 1), i = Math.min(N - 2, Math.floor(f)), q = f - i; const a = pt(i, t * w), b = pt(i + 1, t * w); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q] }
  // facing and tone
  const nor = prof.map((_, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(N - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dy, dz) || 1; return [dz / q, -dy / q] })
  const face = nor.map((n) => n[0] * v[0] + n[1] * v[1])
  const hit = (i, d, max) => { const [py, pz] = prof[i]; for (let j = 0; j < N - 1; j++) { if (Math.abs(j - i) < 3) continue
    const a = prof[j], ey = prof[j + 1][0] - a[0], ez = prof[j + 1][1] - a[1], det = d[0] * -ez + d[1] * ey; if (Math.abs(det) < 1e-9) continue
    const ry = a[0] - py, rz = a[1] - pz, t = (ry * -ez + rz * ey) / det, u = (d[0] * rz - d[1] * ry) / det
    if (t > 0.15 && t < max && u >= 0 && u <= 1) return t } return 0 }
  let tone = prof.map((_, i) => {
    const sg = face[i] >= 0 ? 1 : -1, n = [nor[i][0] * sg, nor[i][1] * sg], dif = Math.max(0, n[0] * l[0] + n[1] * l[1])
    let occ = 0; const M = 21; for (let k = 0; k < M; k++) { const a = ((k + .5) / M - .5) * Math.PI, d = [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a)], h = hit(i, d, reach); if (h) occ += Math.cos(a) * (1 - h / reach) }
    occ /= M * 2 / Math.PI
    const shd = dif > 0 && hit(i, l, reach * 1.6) ? 1 : 0
    return amb * (1 - dif) + occK * occ + shK * shd
  })
  tone = smooth(tone, 2)
  if (shade) tone = tone.map((q, i) => shade(q, i / (N - 1), face[i]))
  // runs between fold contours
  const runs = []; let st = 0
  for (let i = 1; i < N; i++) if (face[i] * face[i - 1] < 0) { if (i - st > 1) { runs.push([st, i]); st = i } }
  runs.push([st, N - 1])
  // who is in front: compare depth at the same height across the view
  const hOf = (i) => prof[i][0] * v[1] - prof[i][1] * v[0], dOf = (i) => prof[i][0] * v[0] + prof[i][1] * v[1]
  const samp = ([a, b], h) => { for (let i = a; i < b; i++) { const p = hOf(i), q = hOf(i + 1); if ((p - h) * (q - h) <= 0 && p !== q) return dOf(i) + (dOf(i + 1) - dOf(i)) * (h - p) / (q - p) } return null }
  const span = runs.map(([a, b]) => { let lo = 1e9, hi = -1e9; for (let i = a; i <= b; i++) { lo = Math.min(lo, hOf(i)); hi = Math.max(hi, hOf(i)) } return [lo, hi] })
  const before = runs.map(() => new Set())
  runs.forEach((A, a) => runs.forEach((Bq, b) => { if (b <= a) return; const lo = Math.max(span[a][0], span[b][0]), hi = Math.min(span[a][1], span[b][1]); if (hi - lo < 0.05) return
    let s = 0; for (let k = 1; k < 8; k++) { const h = lo + (hi - lo) * k / 8, p = samp(A, h), q = samp(Bq, h); if (p !== null && q !== null) s += p - q }
    if (s > 0) before[a].add(b); else before[b].add(a) }))
  const order = [], left = new Set(runs.map((_, i) => i))
  while (left.size) { let pick = [...left].find((i) => ![...before[i]].some((j) => left.has(j))); if (pick === undefined) { console.log('cycle'); pick = [...left][0] } order.push(pick); left.delete(pick) }
  // cuts
  const K = Math.round(w / gap), cuts = Array.from({ length: K }, (_, k) => ({ x: (k + .5 + (R() - .5) * .3) * w / K, th: th[0] + (th[1] - th[0]) * R(), ph: R() * 9 }))
  const P = (p) => `${n1(p[0])} ${n1(p[1])}`
  let out = ''
  for (const r of order) {
    const [a, b] = runs[r], idx = Array.from({ length: b - a + 1 }, (_, k) => a + k), d = 'M' + idx.map((i) => P(pt(i, eL[i]))).join('L') + 'L' + [...idx].reverse().map((i) => P(pt(i, eR[i]))).join('L') + 'Z'
    out += `<path d="${d}" fill="@c" stroke="@i" stroke-width="${line}"/>`
    let ink = ''
    for (const c of cuts) {
      let cur = []
      const flush = () => { cur = cur.filter((_, j) => j % 3 === 0 || j === cur.length - 1); if (cur.length > 1) ink += 'M' + cur.map((q) => P(q[0])).join('L') + 'L' + cur.reverse().map((q) => P(q[1])).join('L') + 'Z'; cur = [] }
      for (const i of idx) {
        const f = (tone[i] + bias(c.x / w, i / (N - 1)) - c.th) / (1 - c.th), h = Math.min(1, Math.max(0, f)) ** pow * w / K * 0.58, x = c.x + Math.sin(i * .09 + c.ph) * .12 * gap
        const x0 = Math.max(eL[i], x - h), x1 = Math.min(eR[i], x + h)
        if (h > 0.13 && x1 > x0) cur.push([pt(i, x0), pt(i, x1)]); else flush()
      }
      flush()
    }
    out += `<path d="${ink}" fill="@i"/>`
    if (on[r]) out += on[r]({ pt, map, idx, eL, eR })
    if (thick) for (const E of ends === 2 ? [eL, eR] : ends === 1 ? [eR] : [eL]) { const q = 'M' + idx.map((i) => P(pt(i, E[i]))).join('L'); out += `<path d="${q}" fill="none" stroke="@i" stroke-width="${thick + 2 * 1.1}" stroke-linecap="butt"/><path d="${q}" fill="none" stroke="@c" stroke-width="${thick}" stroke-linecap="butt"/>` }
  }
  return { body: out, map, runs, order, proj, N, scale, pt }
}

/** Things fitted round a roll of the sheet s: centre c [y,z], in the sheet's own units. */
export const around = (s, c, yaw, pitch) => {
  const v = Math.atan2(Math.sin(pitch * D), Math.cos(pitch * D) * Math.cos(yaw * D)) // angle of the viewer in the profile plane, y over z
  const at = (r, x, a) => s.proj(x, c[0] + r * Math.sin(v + a), c[1] + r * Math.cos(v + a))
  const arc = (r, x, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return at(r, typeof x === 'function' ? x(a) : x, a) })
  const path = (...p) => 'M' + p.flat().map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L')
  const H = Math.PI / 2
  /** front half of a band between x = a and x = b */
  const band = (r, xa, xb) => path(arc(r, xa, -H, H), arc(r, xb, H, -H)) + 'Z'
  const back = (r, xa, xb) => path(arc(r, xa, H, 3 * H), arc(r, xb, 3 * H, H)) + 'Z'
  const annF = (r1, r2, x) => path(arc(r1, x, -H, H), arc(r2, x, H, -H)) + 'Z'
  const annB = (r1, r2, x) => path(arc(r1, x, H, 3 * H), arc(r2, x, 3 * H, H)) + 'Z'
  /** affine for a unit disc standing on the band at angle a, turned by `spin` degrees */
  const disc = (r, x, a, spin) => { const n1 = (n) => Math.round(n * 1000) / 1000; const o = at(r, x, a), X = at(r, x + 1, a), u = Math.cos(v + a), w = -Math.sin(v + a), T = s.proj(x, c[0] + r * Math.sin(v + a) + u, c[1] + r * Math.cos(v + a) + w)
    const ex = [X[0] - o[0], X[1] - o[1]], ey = [o[0] - T[0], o[1] - T[1]], q = spin * D, C = Math.cos(q), S = Math.sin(q)
    return `matrix(${[ex[0] * C + ey[0] * S, ex[1] * C + ey[1] * S, -ex[0] * S + ey[0] * C, -ex[1] * S + ey[1] * C, ...o].map(n1).join(' ')})` }
  return { at, arc, path, band, back, annF, annB, disc, H }
}
