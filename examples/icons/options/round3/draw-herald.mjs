import * as K from '../ink.mjs'
import { sheet, turtle, spiral, around } from './sheet.mjs'
import { curve, hawk, seal } from './parts.mjs'
const inw = (...a) => [...spiral(...a)].reverse().map(([l, k]) => [l, -k])
const RAD = [14.8,15.2,14.9,14.2,14.9,15.8,15.3,14.3,14.4,15.2,15.9,15.1,14.1,14.6,15.4,15]
const RAD2 = [14.3,14.4,15.4,16,15.2,14.2,14.5,15.3,15,14.2,14.5,15.6,15.9,15,14.3,14.7]
const RAD3 = [15.4,14.6,14.2,15,16,16.2,15,14.6,15.2,15.6,14.8,14.2,14.9,15.8,16.1,15.8]
/** Centre of the first or last turn of a profile. */
const mid = (p, n, end) => { const q = end ? p.slice(-n) : p.slice(0, n); return [0, 1].map((k) => (Math.min(...q.map((a) => a[k])) + Math.max(...q.map((a) => a[k]))) / 2) }
const wide = (q, w = 3) => q.map(([x, y]) => `${x},${y}`).join(' ')

// F decree, both rolls, writing and a wax seal on the lower roll
const fo = { yaw: 28, pitch: 24, roll: -6 }
const f = sheet({ ...fo, prof: turtle(0, 0, 196, [...inw(6.5,3.4,1.2,1), [6,-.12,-.02],[40, 0.0, .006],[8,.02,.12], ...spiral(8.5,4,1.6,1)]), w: 66, hi: (s) => 1 - .05 * Math.sin(Math.PI * Math.min(1, s * 1.7)), lo: (s) => .05 * Math.sin(Math.PI * Math.min(1, s * 1.7)),
  fit: [50, 45, 96], amb:1.0, th:[.25,.7], shade: (q, s) => q + (s > .2 && s < .36 ? .55 * (.36 - s) / .1 : 0), tears: [[.4,1,6,.012],[.5,0,5,.012],[.62,1,3,.01]], thick:1, ends: 0 })
/** Written lines: words of slanted pen strokes, thick and thin, lying on the sheet. */
const pen = (sh, s0, h, t0, t1, seed) => { K.reseed(seed); let r = seed * 77 + 5; const q = () => ((r = (r * 16807) % 2147483647) / 2147483647); let d = '', t = t0; const st = .021
  while (t < t1) { const n = 3 + Math.floor(q() * 4); for (let k = 0; k < n && t < t1; k++, t += st) { const up = q() < .18 ? h * .7 : 0, dn = !up && q() < .14 ? h * .6 : 0
      const c = [[s0 - up, t + .012], [s0 - up + h * .12, t + .022], [s0 + h + dn - h * .1, t + .012], [s0 + h + dn, t + .002], [s0 + h * .8, t + .001]].map(([a, b]) => sh.map(a, b).map((n) => n.toFixed(1)).join(' ')); d += 'M' + c.join('L') + 'Z' }
    t += st * 1.1 } return K.I(d) }
const writing = pen(f, .39, .024, .16, .86, 8) + pen(f, .445, .024, .16, .8, 5) + pen(f, .5, .024, .16, .5, 9)
/** Cuts running in from the right-hand edge, lying on the sheet. */
const edgeCuts = (sh, s0, s1, n, t, len, w = 1.6) => K.range(n, (i) => { const s = s0 + (s1 - s0) * i / (n - 1), l = len * (.45 + .55 * Math.abs(Math.sin(i * 2.3 + 1))) * (.5 + .5 * i / n); return K.B([[s, t], [s + .001, t - l / 2], [s, t - l]].map((q) => sh.map(...q).map((v) => v.toFixed(1)).join(',')).join(' '), w, true) })
const F = f.body + edgeCuts(f, .485, .6, 8, .985, .16) + writing + seal('translate(68 70) rotate(-7) scale(1.25)', { rad: RAD, drips: [[-4, 11, 2.6], [4.6, 5, 2]] })

// G tight roll bound with a ribbon and sealed
const go = { yaw: 42, pitch: 16, roll: 24 }, gp = turtle(0, 0, 200, spiral(14, 4.5, 2.4, 1))
const g = sheet({ ...go, prof: gp, w: 88, fit: [50,46,106], thick:1.2, amb:1, th:[.3,.7], gap:2.8, shade: (q, s) => q + (s > .66 ? .6 : 0) })
const ga = around(g, mid(gp, 150), 42, 16)
const gb = `<path d="${ga.band(14.6, 6, 16)}" fill="@i" stroke="@c" stroke-width="1.6"/>` 
const gTails = (a) => a.map(([d, k]) => `<path d="${d}" fill="${k ? '@c' : '@i'}" stroke="${k ? '@i' : '@c'}" stroke-width="1.7"/>`).join('')
const G = g.body + gb + K.G('66,18 72,24 76,33', 1.2) +
  gTails([['M62 56C62 66 55 69 56 78L66 80C66 72 73 68 73 56Z', 0], ['M56 78C56 84 62 88 60 98L66 94L71 99C73 90 66 86 66 80Z', 1],
          ['M70 54C73 62 82 62 85 70L93 64C89 57 81 57 79 50Z', 0], ['M85 70C86 76 82 80 84 87L88.5 82.5L95 84C93 77 95 70 93 64Z', 1]]) +
  K.HI(57,79,61,81,66,80.5,75,8,5,1.5) + K.HI(85.5,70,89,68,93,65,95,8,5,1.5) + K.G('66,58 64,66 60,72', 1.1) +
  seal('translate(70 43) rotate(8) scale(1.32)', { rad: RAD2, drips: [] })

// H roll pushed through the Duke's signet ring
const ho = { yaw: -48, pitch: 18, roll: -30, amb:1, th:[.25,.7] }, hp = turtle(0, 0, 160, spiral(11, 4, 2.3, 1))
const h = sheet({ ...ho, prof: hp, w: 100, fit: [50,50,110], thick:1.2, gap:2.8, shade: (q, s) => q + (s > .62 ? .6 : 0) })
const hc = mid(hp, 130), hr = Math.max(...hp.map((p) => Math.hypot(p[0] - hc[0], p[1] - hc[1]))) + .5, ha = around(h, hc, -48, 18), b0 = .62
const hw = (s) => (a) => s * (6 + 6 * Math.max(0, Math.cos(a - b0)) ** 4)
const face = (r, R, sw = 1.6) => K.T(ha.disc(r, 0, b0, SPIN), `<circle r="${R}" fill="@i" stroke="@c" stroke-width="${sw}"/>`)
const SPIN = -48, r2 = hr + 3
const ribs = K.range(5, (q) => { const x = -4 + q * 2; return K.G([-.95, -.75, -.5 + q * .03, -.35 + (q % 2) * .12].map((a) => ha.at(r2, x, a * 1.0).map((v) => v.toFixed(1)).join(',')).join(' '), 1) })
const H = h.body +
  K.O(ha.annB(hr, r2, hw(1)), 1.6) + `<path d="${ha.band(r2, hw(-1), hw(1))}" fill="@i" stroke="@c" stroke-width="1.8"/>` + ribs + K.C(ha.annF(hr, r2, hw(1))) + K.L(ha.path(ha.arc(hr, hw(1), -ha.H, ha.H)), 1.4) +
  K.range(9, (q) => face(r2 - 1 + q * .5, 13, q ? 0 : 3)) + face(r2 + 3.2, 12.3, 1.3) + face(r2 + 3.2, 10.4, 1) + K.T(ha.disc(r2 + 3.2, 0, b0, SPIN), K.T('scale(.98)', hawk()))

// I cascade: the long decree tumbling down, sealed at its foot
const i = sheet({ prof: turtle(0, 0, 146, [...inw(7,3.2,1.25,1),[10,-.06,.02],[22,.03,.09],[16,.12,.1],[20,.04,-.08],[16,-.14,-.1],[14,-.05,.02],[8,.05,.16],...spiral(6,3,1.4,1)]), w: 46, yaw: 42, pitch: 20, roll: 0, fit:[50,43,99], amb:1, th:[.25,.7], thick:1, ends: 0, shade: (q, s) => q + (s > .93 ? .6 : 0) })
const I = K.T('translate(5 3) scale(.9)', i.body +
  gTails([['M73 79C75 85 70 88 72 95L79 95C78 89 82 85 80 77Z', 0]]) + K.G('76.5,80 77.5,85 74.5,90', 1) + seal('translate(76 99) rotate(10) scale(.95)', { rad: RAD2 }))

// J the Duke's seal: a pool of wax on a torn corner of the decree
const J = seal('translate(50 41) rotate(-7) scale(2.5)', { rad: RAD3, drips: [[-5, 9, 2.6], [1.5, 3.4, 1.7], [6.5, 6, 2.1]], halo: 1.2 })
const N = (c, note, body) => ({ name: 'heraldofthechange-' + c, note, side: 'evil', body })
export default [
  N('f', "The Emperor's decree unrolled, with lines of script and the Duke's hawk seal in dripping wax, as he seals it in the first film.", F),
  N('g', "The decree rolled up and pushed through Duke Leto's signet ring; the ring is from the first film, the pairing is invented.", H),
  N('h', "The decree rolled tight, bound with a ribbon and closed with the Duke's hawk seal; the seal is from the first film.", G),
  N('i', 'A long decree tumbling down in folds with a small hawk seal hanging from its foot; the seal is from the first film.', I),
  N('j', "Not a scroll: the Duke's hawk stamped in running wax, after the close-up of the seal in the first film.", J),
]
export { f, pen, edgeCuts, gTails, RAD, RAD2, RAD3 }
