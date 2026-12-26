import { I, C, H, O, S, L, K, T, B, G, HI, HC, brush, circ, range, pol, reseed } from '../../ink.mjs'
const f = (n) => Math.round(n * 100) / 100
// Smooth curve through [x,y,w] points.
const smooth = (pts, per = 16) => {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    for (let j = 0; j < per; j++) { const t = j / per
      out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))) }
  }
  return [...out, pts.at(-1)]
}
const P = (s) => s.trim().split(/\s+/).map((q) => q.split(',').map(Number))
const normals = (p) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
/** Variable-width ribbon through "x,y,width" points. off/k shift and thin it, for highlights. */
const limb = (s, off = 0, k = 1, from = 0, to = 1) => {
  let p = smooth(P(s)); const N0 = normals(p); const n = p.length
  const idx = p.map((_, i) => i).filter((i) => i / (n - 1) >= from && i / (n - 1) <= to), m = idx.length
  const side = (sg) => idx.map((i, j) => { const [x, y, w] = p[i], [nx, ny] = N0[i], t = j / (m - 1), tp = off || k < 1 ? Math.sin(Math.PI * t) ** 0.6 : 1, h = (w / 2) * (off + sg * k * tp); return `${f(x + nx * h)} ${f(y + ny * h)}` })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
const smoothClosed = (s) => { const p = P(s), n = p.length; let d = `M${p[0][0]} ${p[0][1]}`
  for (let i = 0; i < n; i++) { const [a, b, c, e] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}` }
  return d + 'Z' }

// ---- the pet
const hand = (x, y, dir, k = 1, tilt = 0) => {
  // planted hand, seen side on: wrist at x,y, fingers spread toward dir
  const q = (s) => P(s).map(([a, b, w]) => `${f(x + dir * a * k)},${f(y + b * k)},${f(w * k)}`).join(' ')
  const fingers = ['-1,1,3 -4,4,2.6 -5.5,8,2.4 -7,10.5,1', '1,3,3.2 1,6.5,2.8 -.5,10.5,2.5 -1.5,13,1', '2,2,3.2 5,5,2.8 5.5,9.5,2.5 6,12.5,1', '3,1,3.2 8,2.8,2.8 10.5,6.5,2.5 12.5,9.5,1', '3,-.5,3 9,-.5,2.6 13.5,2,2.3 17,5,.9']
  const o = fingers.map(q)
  return T(`rotate(${tilt} ${x} ${y})`, o.map((s) => `<path d="${limb(s)}" fill="@i" stroke="@c" stroke-width="${1.5 * k}"/>`), I(smoothClosed(['-2.5,-3', '2.5,-3', '5,1', '3,5', '-1,5', '-3,2'].map((s) => { const [a, b] = s.split(',').map(Number); return `${f(x + dir * a * k)},${f(y + b * k)}` }).join(' '))), o.map((s) => I(limb(s))), o.map((s) => C(limb(s, -0.25, 0.22, 0.25, 0.72))))
}
const leg = (s, hx, hy, dir, k, tilt, hi = -0.35) => S(limb(s), 1.8) + hand(hx, hy, dir, k, tilt) + C(limb(s, hi, 0.2, 0.08, 0.42)) + C(limb(s, hi, 0.2, 0.55, 0.92))
const pet = () => { reseed(3); return [
  // far legs
  leg('40,46,7 24,34,6 17,50,5 12,66,3.6', 12, 67, -1, 0.72, 0, 0.3),
  leg('64,50,7 77,33,6.500 85,36,6 89,48,5 91,60,3.6', 91, 61, 1, 0.72, 0),
  // near left and right
  leg('60,46,10 72,14,10 86,8,10 98,34,8.500 106,68,5.4', 106, 70, 1, 1.12, 8),
  leg('42,38,10 29,14,10 17,12,10 5,37,8.500 -3,69,5.4', -3, 71, -1, 1.12, -8, 0.35),
  // body
  S(smoothClosed('17,38 24,23 40,16 56,20 66,31 73,44 71,58 61,67 47,68 31,62 20,51'), 2),
  G('25,37 24.5,47 31,56', 4.6), G('30,28 36,22.5 44,20.5', 3.8), G('34,32 31,40 33,49', 2),
  // near right legs, both rising from the shoulder
  leg('52,50,12 58,32,12 68,27,11.500 74,42,9.500 74,62,8 71,84,6', 71, 86, 1, 1.25, 0),
  I(smoothClosed('41,50 46,43 56,40 60,47 58,57 50,62 43,58')), G('49,42 53,34 60,30', 2.200),
].join('') }

// ---- the life-support orb
const orb = () => { reseed(5)
  const cx = 52, cy = 33, R = 33, out = []
  const hose = (s, seg = true) => { const p = smooth(P(s)), N = normals(p); let r = `<path d="${limb(s)}" fill="@c" stroke="@i" stroke-width="2"/>`
    if (seg) for (let i = 3; i < p.length - 1; i += 5) { const [x, y, w] = p[i], [nx, ny] = N[i]; r += L(`M${f(x + nx * w * .48)} ${f(y + ny * w * .48)}Q${f(x + ny * w * .25)} ${f(y - nx * w * .25)} ${f(x - nx * w * .1)} ${f(y - ny * w * .1)}`, 1.3) }
    return r }
  const plug = (x, y, a) => T(`translate(${x} ${y}) rotate(${a})`, I('M-4 -1H4V5H2.6V11L0 14L-2.6 11V5H-4Z'), C('M-2.4 1H-.8V4H-2.4Z'))
  out.push(hose('60,60,5 68,78,5 84,76,5 88,60,5 98,56,5 104,66,4.6'), plug(104.3, 66, -20))
  out.push(hose('42,60,5 38,76,5 20,74,5 12,86,5 4,88,4.6'), plug(4, 88, 75))
  out.push(hose('50,60,6 46,78,6 54,88,6 47,102,5.6'), plug(47, 102, 22))
  out.push(hose('56,60,5.4 62,76,5.4 72,86,5.4 70,98,5'), plug(70, 98, 8))
  out.push(I(circ(cx, cy, R)))
  // suckers, placed on the ball and foreshortened
  const tilt = 0.42, rows = [[-1.15, 5], [-0.68, 9], [-0.2, 12], [0.28, 12], [0.76, 9], [1.2, 5]]
  rows.forEach(([lat, n], ri) => { for (let j = 0; j < n; j++) { const lon = (j + (ri % 2) / 2) / n * 2 * Math.PI + 0.15
    let [x, y, z] = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
    ;[y, z] = [y * Math.cos(tilt) + z * Math.sin(tilt) * -1 * -1, z * Math.cos(tilt) - y * Math.sin(tilt)]
    if (z < 0.2) continue
    const r = 6.300, a = Math.atan2(y, x) * 180 / Math.PI
    out.push(T(`translate(${f(cx + x * R * .97)} ${f(cy + y * R * .97)}) rotate(${f(a)}) scale(${f(z)} 1)`, C(circ(0, 0, r)), I(circ(.5, .3, r - 1.7)), K('M-2.8 1.6A3.100 3.100 0 0 1 1.200 -2.8', 1.1), C(circ(.4, .3, 1.3))))
  } })
  out.push(K(`M${cx - 30.5} ${cy - 4}A31 31 0 0 1 ${cx - 6} ${cy - 30.5}`, 1.8))
  // collar
  out.push(O('M37 57Q52 68 66 57L64 64Q52 72 40 64Z', 2), HI(54, 64, 60, 63, 64, 60, 100, 4, 5, 1.2))
  return out.join('') }

// ---- the claw chair
const chair = () => { reseed(7)
  // real 3D: chair space is x across, y up, z toward the sitter's knees; then turned and seen from a little above
  const yaw = -0.85, pit = 0.3, sc = 41
  const pr = ([x, y, z]) => { const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = -x * Math.sin(yaw) + z * Math.cos(yaw), k = 5 / (5 - Z * .8)
    return [f(56 + X * sc * k), f(52 - (y * Math.cos(pit) - Z * Math.sin(pit)) * sc * k)] }
  const path = (pts, close = true) => 'M' + pts.map((p) => pr(p).join(' ')).join('L') + (close ? 'Z' : '')
  const out = [], seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1)))
  // backrest: an arch in x,y that leans back and wraps forward at the sides
  const W = .82, Hh = 1.42
  const arch = (k, dz = 0, y0 = -.1) => seq(41, (t) => { const a = Math.PI * (1 - t), x = Math.cos(a), s = Math.sin(a) ** .75; return [W * k * Math.sign(x) * Math.abs(x) ** .7, y0 + (Hh * (k * .5 + .5) - y0) * s, -.72 - .22 * s + .34 * Math.abs(x) ** 2 + dz] })
  const outer = arch(1), outerB = arch(1.03, -.34), inner = arch(.8, .03)
  out.push(S(path(outerB), 1.6), I(path([...outer, ...[...outerB].reverse()])), I(path([...outer.slice(20), ...outerB.slice(20).reverse()])))
  out.push(O(path(outer), 2.4), I(path(inner)))
  // padded channels
  const kk = .72, ytop = (x) => -.1 + (Hh * (kk * .5 + .5) - .02 + .1) * Math.sqrt(1 - Math.min(1, (Math.abs(x) / (W * kk)) ** 2.86)) ** .75
  const at = (x, y) => [x, y, -.68 - .22 * (y + .1) / (Hh + .1) + .34 * x * x]
  const pad = (u0, u1) => { const X0 = W * kk * u0, X1 = W * kk * u1; return path([...seq(8, (t) => at(X0, -.1 + (ytop(X0) + .1) * t)), ...seq(8, (t) => { const x = X0 + (X1 - X0) * t; return at(x, ytop(x)) }), ...seq(8, (t) => at(X1, ytop(X1) + (-.1 - ytop(X1)) * t))]) }
  ;[[-.985, -.55], [-.47, -.04], [.04, .47], [.55, .985]].forEach(([a, b], i) => { out.push(C(pad(a, b)), I(pad(b - (b - a) * .3, b)))
    for (let j = 0; j < 9; j++) { const x = W * kk * (b - (b - a) * .28), y = .1 + j * .12; if (y > ytop(x) - .08) break; const [p, q] = pr(at(x, y)); out.push(I(`M${p} ${f(q - .7)}L${f(p - 3 - (j * 7 % 3) * .7)} ${q}L${p} ${f(q + .7)}Z`)) } })
  // near arm sits at x=+W (viewer side); far arm at x=-W
  const top = .42, armZ = [-.55, .95]
  const arm = (sx) => { const z = (i) => armZ[0] + (armZ[1] - armZ[0]) * i / 5, xi = sx * W * .82, xo = sx * W * 1.12
    let r = ''
    for (let i = 0; i < 5; i++) { const a = z(i) + .008, b = z(i + 1) - .008
      r += S(path([[xi, top, a], [xo, top, a], [xo, top - (sx > 0 ? .24 : .06), a], [xo, top - (sx > 0 ? .24 : .06), b], [xo, top, b], [xi, top, b]]), 1.2) + C(path([[xi, top, a + .03], [xo, top, a + .03], [xo, top, b - .03], [xi, top, b - .03]])) + (sx > 0 ? C(path([[xo, top - .05, a + .04], [xo, top - .19, a + .04], [xo, top - .19, a + .12], [xo, top - .05, a + .12]])) : '') }
    return r }
  const talons = (sx) => { let r = ''; const n = 5, dz = (armZ[1] - armZ[0]) / n
    for (let i = 0; i < n; i++) { const z0 = armZ[0] + dz * i + .01, z1 = z0 + dz - .02, L0 = [.8, 1.05, 1.2, 1.24, 1.12][i], xo = sx * W * 1.1
      const bow = (t) => xo + sx * (.16 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - .3 * t * t), y = (t) => top - .22 - L0 * t, wd = (t) => (1 - t ** 2.6) * (1 + .12 * Math.sin(Math.PI * t)), zc = (z0 + z1) / 2, sw = -.1
      const e = (s) => seq(18, (t) => [bow(t), y(t), zc + s * dz * .5 * wd(t) + sw * t * t])
      const mid = (q) => seq(18, (t) => [bow(t), y(t), zc + q * dz * .5 * wd(t) + sw * t * t])
      r += O(path([...e(-1), ...e(1).reverse()]), 2.2) + I(path([...mid(-.05), ...e(-1).reverse()]))
      const m = mid(-.05).map(pr); for (let j = 1; j < 14; j += 1.5) { const [x, yy] = m[Math.floor(j)]; r += I(`M${x - .3} ${yy - .8}L${f(x - 3.2 + j * .12)} ${yy}L${x - .3} ${yy + .8}Z`) } }
    return r }
  // far arm inner wall, seat, front
  out.push(I(path([[-W * .82, top, armZ[0]], [-W * .82, top, armZ[1]], [-W * .82, -.1, armZ[1]], [-W * .82, -.1, armZ[0]]])), I(path([[-W * .8, top, armZ[1]], [-W * 1.14, top, armZ[1]], [-W * 1.08, .02, armZ[1]], [-W * .8, .02, armZ[1]]])), arm(-1))
  out.push(I(path([[-W * .9, .1, .92], [W * .98, .1, .92], [W * 1.12, .1, .92], [W * 1.2, -.22, .86], [W * 1.02, -.5, .7], [W * .7, -.8, .6], [-W * .6, -.75, .6]])))
  out.push(O(path([[-W * .8, .06, -.6], [W * .8, .06, -.6], [W * .8, .06, .98], [-W * .8, .06, .98]]), 2), O(path([[-W * .8, .06, .98], [W * .8, .06, .98], [W * .78, -.2, 1], [-W * .78, -.2, 1]]), 2))
  for (let j = 0; j < 9; j++) { const [p, q] = pr([-W * .74 + j * .17, .06, -.5]), [u, v] = pr([-W * .74 + j * .17, .06, -.1 - (j % 3) * .12]); out.push(I(`M${p - .9} ${q}L${u} ${v}L${p + .9} ${q}Z`)) }
  // front talons under the seat
  for (let i = 0; i < 3; i++) { const w = W * 1.76 / 3, x0 = -W * .88 + i * w, L0 = [.98, 1.1, 1.02][i]
    const e = (s) => seq(16, (t) => [x0 + w / 2 + s * w * .5 * (1 - t ** 2.6), -.2 - L0 * t, .98 + .14 * Math.sin(Math.PI * t) - .3 * t * t])
    out.push(O(path([...e(-1), ...e(1).reverse()]), 2), I(path([...e(.1), ...e(1).reverse()]))) }
  out.push(talons(1), L(path([[W * .8, top, armZ[0]], [W * .8, top, armZ[1] + .01], [W * .8, .06, armZ[1] + .01]], false), 1.8), arm(1), L(path([[W * .81, top, armZ[0] + .1], [W * .81, top, armZ[1]]], false), 1.8))
  return out.join('') }

// ---- the gas tooth
const tooth = () => { reseed(9)
  const crown = 'M20 54C15 46 17 37 26 38C33 38 38 43 44 43C51 43 58 37 66 40C76 44 75 55 69 63C65 71 67 84 61 97C59 102 54 102 53 95C52 84 51 74 46 74C41 74 39 84 34 96C31 102 25 100 25 93C26 78 27 64 20 54Z'
  const puff = (s) => S(limb(s), 1.7)
  return puff('45,46,5 52,30,11 68,24,13 78,10,13 68,-3,11 55,2,8 58,11,5 65,9,2') + puff('43,47,5 36,34,9 20,30,11 9,17,11 16,3,10 29,5,7.500 28,14,4.500 21,14,2') + puff('45,47,6 45,30,10 38,16,10 42,2,9 50,-8,5 58,-10,1.500') +
    C(limb('45,46,5 52,30,11 68,24,13 78,10,13 68,-3,11 55,2,8', .3, .16, .15, .5)) + C(limb('45,46,5 52,30,11 68,24,13 78,10,13 68,-3,11 55,2,8', .3, .16, .55, .85)) + C(limb('43,47,5 36,34,9 20,30,11 9,17,11 16,3,10 29,5,7.500', -.3, .16, .15, .5)) + C(limb('43,47,5 36,34,9 20,30,11 9,17,11 16,3,10 29,5,7.500', -.3, .16, .55, .85)) + C(limb('45,47,6 45,30,10 38,16,10 42,2,9 50,-8,5', -.3, .18, .2, .75)) +
  T('rotate(-9 46 70)', O(crown, 2.8),
    I('M72 44C76 53 71 60 68 65C65 73 67 85 61 97C59 102 54 102 53 95L52.4 88C57 92 58 82 58 74C58 65 66 60 67 51C67 46 66 43 64 40C67 40 70 41 72 44Z'),
    HI(67, 48, 66, 60, 58, 72, 188, 11, 10, 1.7), HI(27, 97, 26, 84, 27, 70, 5, 5, 7, 1.4), HI(22, 45, 21, 52, 25, 60, 0, 5, 4, 1.3),
    I('M46 74C41 74 39 84 34 96L33 98C36 84 36 71 45 69C52 69 53 78 53.4 92C52 80 50 74 46 74Z'),
    I('M37 41L36.500 50L43 55L39 63L44.500 69L43.500 62L50 54L45 49L52 41Q44 44 37 41Z'), I('M60 41L57 46L60 50L57.500 45.500Z'), B('26,43 29,46 34,47', 1.6)) }

// ---- the pipe
const pipe = () => { reseed(11)
  const o = []
  // smoke off the far end
  const sm = '-5,38,3 -8,28,7 0,18,9 10,10,9.500 15,0,9 10,-10,7.500 0,-11,5.500 -4,-4,4 1,1,3 5,-3,1.200'
  o.push(S(limb('-5,38,2 -13,31,5 -18,22,6 -15,13,5.500 -11,6,4 -13,-1,1.200'), 1.6), S(limb(sm), 1.7), C(limb(sm, -.3, .18, .14, .42)), C(limb(sm, -.3, .18, .47, .78)))
  // palm and wrist
  o.push(O('M17 30C11 46 13 64 23 76C27 82 27 88 27 96H57C56 88 57 82 61 76C69 66 69 48 62 30Z', 2.6))
  o.push(I('M62 34C68 50 68 66 60 76C56 82 55 88 56 96H48C48 86 50 80 54 73C49 74 44 74 40 72C52 70 62 60 62 34Z'), HI(54, 72, 48, 82, 48, 95, 184, 9, 7, 1.6), HI(17, 58, 19, 68, 26, 77, 10, 6, 6, 1.4))
  // the pipe: stepped sections, narrowing to the mouthpiece
  const sec = (x, w, h1, h2) => O(`M${x} ${42 - h1}L${x + w} ${42 - h2}Q${x + w + 1.4} 42 ${x + w} ${42 + h2}L${x} ${42 + h1}Q${x - 1.4} 42 ${x} ${42 - h1}Z`, 2) + I(`M${x} ${42 - h1 * .2}L${x + w} ${42 - h2 * .2}Q${x + w + 1} ${42 + h2 * .5} ${x + w} ${42 + h2}L${x} ${42 + h1}Z`)
  o.push(sec(94, 20, 2, 2.6), sec(76, 20, 3.400, 2.800), sec(58, 20, 4.800, 4.200), sec(4, 56, 6.500, 6), S('M56 34.500H60.500Q62 42 60.500 49.500H56Z', 1.2), S('M75.500 36.800H79Q80 42 79 47.200H75.500Z', 1.2))
  o.push(S('M-7 33H7Q9 42 7 51H-7Q-10 42 -7 33Z', 1.5), C('M-3 35.500H4.500L5 38.500H-3.500Z'), C(circ(-7, 42, 2.400, 7)), I(circ(-7.300, 42, 1.400, 5)))
  // thumb under the pipe
  o.push(O('M64 66C60 74 50 72 41 66C34 62 31 57 34 53.500C38 50 45 53 51 55C57 56 61 55 64 52Z', 2.4), I('M64 60C61 68 52 68 44 64C40 62 36 60 34 58C35 62 40 65 45 68C53 73 60 73 64 66Z'), C('M36 55.500C39 54.500 42 56 43.500 58C41 60 37 58.500 36 55.500Z'), L('M36 55C39 53.500 43 55.500 44.500 58.500C41 61 37 59 36 55Z', 1.2))
  // fingers over the top
  const fin = (x, w, t, b, tilt) => T(`rotate(${tilt} ${x} 40)`, O(`M${x - w / 2} ${t + 6}C${x - w / 2} ${t - 2} ${x + w / 2} ${t - 2} ${x + w / 2} ${t + 6}C${x + w / 2 + .8} ${t + 14} ${x + w / 2 - .8} ${b - 14} ${x + w / 2 - .6} ${b - 5}C${x + w / 2 - 1} ${b + 2} ${x - w / 2 + 1} ${b + 2} ${x - w / 2 + .6} ${b - 5}C${x - w / 2 + .8} ${b - 14} ${x - w / 2 - .8} ${t + 14} ${x - w / 2} ${t + 6}Z`, 2.4),
    I(`M${x + w / 2} ${t + 5}C${x + w / 2 + .8} ${t + 14} ${x + w / 2 - .8} ${b - 14} ${x + w / 2 - .6} ${b - 5}C${x + w / 2 - 1} ${b} ${x + 1} ${b + 1} ${x} ${b}C${x + w * .25} ${b - 4} ${x + w * .2} ${b - 12} ${x + w * .24} ${t + 14}Z`),
    HI(x + w * .24, t + 12, x + w * .22, (t + b) / 2, x + w * .2, b - 5, 182, 3, 6, 1.3))
  const ring = (x, y, w, tilt) => T(`rotate(${tilt} ${x} 40)`, S(`M${x - w / 2 - 1.5} ${y}L${x - w / 2 + .5} ${y - 6}H${x + w / 2 - .5}L${x + w / 2 + 1.5} ${y}L${x + w / 2} ${y + 6}H${x - w / 2}Z`, 1.4), C(`M${x - w * .3} ${y - 3.600}H${x + w * .1}L${x} ${y + .4}H${x - w * .36}Z`))
  o.push(fin(20, 11.500, 25, 53, 5), fin(31.500, 12, 21, 56, 2), fin(43, 11.500, 22, 55, -2), fin(53.500, 10, 27, 51, -5))
  o.push(ring(31.500, 29, 12, 2), ring(53.500, 34, 10, -5), ring(20, 33, 11.500, 5))
  // sleeve
  o.push(S('M21 90Q41 84 62 90C64 96 67 102 70 108Q42 116 13 108C17 102 20 96 21 90Z', 1.8), G('27,92 25,100 20,107', 3), G('36,91 36,100 34,109', 2.2), G('46,91 48,100 50,109', 1.8), G('55,92 58,100 62,107', 1.4), K('M22 91.500Q41 86 61 91.500', 1.200))
  return T('translate(4 -1) rotate(-9 50 50) scale(.93)', o) }

// ---- the spine
const spine = () => { reseed(13)
  const out = [], ks = [1, .96, .9, .82, .73, .63, .53, .43], els = []
  let x = 50, y = 28, a = 0
  ks.forEach((k, i) => { a = [0, 3, 6, 6, 0, -10, -24, -42][i]; const r = a * Math.PI / 180, st = 13 * k
    els.push([x, y, a, k]); x -= Math.sin(r) * st; y += Math.cos(r) * st })
  const V = [S('M-6 -3C-13 -9 -22 -7 -29 4C-31 8 -30 10 -28 8C-22 1 -15 3 -6 5Z', 1.8), S('M6 -3C13 -9 22 -7 29 4C31 8 30 10 28 8C22 1 15 3 6 5Z', 1.8), G('-10,-3 -18,-3.500 -26,3', 2), G('10,-3 15,-3.800 20,-1.500', 1.2),
    O('M-8 -6Q0 -9 8 -6C5.500 -2 5.500 2 7.500 5.500Q0 8.500 -7.500 5.500C-5.500 2 -5.500 -2 -8 -6Z', 2.3), I('M3 -7.400L8 -6C5.500 -2 5.500 2 7.500 5.500L3 7C4 3 4 -3 3 -7.400Z'), S('M-3 -4Q0 -6 3 -4L1.200 6Q0 12 -1.200 6Z', 1.2)]
  // sting
  out.push(T(`translate(${f(x)} ${f(y)}) rotate(${a})`, S('M-3 -4H3C4 2 1 8 -5 12C-3 7 -4 2 -3 -4Z', 1.4)))
  els.reverse().forEach(([x, y, a, k]) => out.push(T(`translate(${f(x)} ${f(y)}) rotate(${a}) scale(${k})`, V)))
  // neck unit
  out.push(T('translate(50 9)', S('M-9 -6L-24 -12Q-36 -13 -42 0Q-33 -5 -25 -1L-9 7Z', 1.8), S('M9 -6L24 -12Q36 -13 42 0Q33 -5 25 -1L9 7Z', 1.8), G('-12,-3 -24,-8 -36,-6', 2.2), C('M-12 2L-22 -3L-21.500 -1.200L-12 4Z'), G('12,-3 20,-7 27,-8', 1.4),
    O('M-9 -15Q0 -19 9 -15L11 7Q8 13 0 14Q-8 13 -11 7Z', 2.4), I('M4 -17.200L9 -15L11 7Q8 13 3 13.700Q5 0 4 -17.200Z'), I('M-5 -12.500Q0 -14.500 5 -12.500L4 -1Q0 .5 -4 -1Z'), C('M-3 -11Q0 -12.200 3 -11L2.600 -8.600Q0 -9.600 -2.600 -8.600Z'), C('M-2.500 -6.800Q0 -7.800 2.500 -6.800L2.200 -4.600Q0 -5.400 -2.200 -4.600Z'), I('M-6.500 2.500Q0 4.500 6.500 2.500V4.600Q0 6.600 -6.500 4.600Z'), I('M-6 7.200Q0 9.200 6 7.200V9Q0 11 -5.500 9Z')))
  return out.join('') }

// ---- the empty robe
const robe = () => { reseed(17)
  const o = []
  const body = 'M35 5C26 9 21 16 17 28C12 42 9 52 14 63C19 73 30 79 34 88C36 96 32 101 24 107C35 109 42 105 45 99C48 107 55 111 64 111C61 107 60 104 61 100C69 108 82 113 97 107C87 104 78 97 74 88C76 80 82 72 87 63C92 52 89 42 84 28C79 16 74 9 65 5Z'
  o.push(S(body, 2))
  ;['34,16 26,32 23,50 33,68 41,86 36,102', '42,19 37,36 37,56 46,76 50,99', '56,19 60,38 60,58 58,80 72,103', '65,16 73,34 76,50 68,70 70,88 85,105', '49,22 48,44 50,62 54,82 55,105', '18,48 22,62 33,75 39,89'].forEach((q, i) => o.push(G(q, [4.6, 3, 2.8, 3.8, 1.6, 2][i])))
  o.push(HC(59, 32, 61, 48, 60, 72, 178, 9, 12, 1.4), HC(37.500, 36, 36, 50, 42, 70, 4, 8, 11, 1.4), HC(76, 42, 77, 50, 70, 66, 185, 6, 6, 1.3))
  o.push(S('M32 7C20 9 11 16 6 27C1 37 -3 45 -7 53C-3 60 6 64 14 62C16 53 21 45 25 36C29 27 33 17 32 7Z', 2), G('23,14 10,30 1,48', 4.4), G('27,19 18,34 11,53', 2.4), G('30,15 28,26 23,36', 1.4), I(circ(3.500, 57.500, 10.5, 4)), K('M-7 54Q4 48 14 62', 1.7))
  o.push(S('M68 7C80 9 89 16 94 27C99 37 103 45 107 53C103 60 94 64 86 62C84 53 79 45 75 36C71 27 67 17 68 7Z', 2), G('77,14 90,30 99,46', 2.4), G('71,20 80,36 89,53', 2), HC(93, 30, 98, 40, 102, 50, 150, 7, 6, 1.300), K('M107 54Q96 48 86 62', 1.7))
  o.push(O('M29 7C36 -3 64 -3 71 7C66 17 59 20 50 20C41 20 34 17 29 7Z', 2.5), I('M34.500 6.500C40 1 60 1 65.500 6.500C61 12.500 55 14.500 50 14.500C45 14.500 39 12.500 34.500 6.500Z'), HI(58, 17, 64, 14, 69, 8, 220, 6, 6, 1.300))
  return T('translate(2 -2) scale(.96)', o) }

export default [
  { name: 'baronharkonnen-r', side: 'evil', body: pipe(), note: "The Baron's fat, ringed hand round the long smoking pipe he draws on in his bath; pipe, rings and smoke are from a Part Two still, the bowl end and sleeve are invented." },
  { name: 'baronharkonnen-s', side: 'evil', body: orb(), note: 'The black studded sphere on hoses that hangs beside him in two Part Two stills; the plugs on the hose ends are invented.' },
  { name: 'baronharkonnen-t', side: 'evil', body: T('rotate(9 50 50)', spine()), note: 'The suspensor that lets him float: the winged unit at the nape is from a Part Two still, the full metal spine below it is invented.' },
  { name: 'baronharkonnen-u', side: 'evil', body: T('translate(3.5 5) scale(.9)', pet()), note: 'His pet from the 2021 film: a glossy black spider-like thing that walks on human hands, as in the stills.' },
  { name: 'baronharkonnen-v', side: 'evil', body: chair(), note: 'His empty clawed chair from the Giedi Prime arena box in Part Two; the talons along the side are from a still, those across the front are invented.' },
]
