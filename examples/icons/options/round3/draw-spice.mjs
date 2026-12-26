import { I, C, O, L, K, S, B, G, T, circ, range, glint, dots, brush } from '../ink.mjs'
import { turned, disc, hose, rib, smoke, spiral, seed, poly } from './lathe.mjs'
const k = 0.2
/** glowing lumps of spice: faceted chunks, lit left, inked right */
const chunk = (x, y, r, a = 0) => T(`translate(${x} ${y}) rotate(${a}) scale(${r})`, O('M-1 .5L-.75 -.55L-.05 -1L.7 -.7L1 .2L.55 .9L-.5 .95Z', .28), I('M-.05 -1L.7 -.7L1 .2L.55 .9L.15 .95L.25 -.1Z'), L('M-.75 -.55L.25 -.1', .16))
const heap = (x, y, r) => [chunk(x + r * .62, y - r * .35, r * .5, 20), chunk(x - r * .62, y - r * .32, r * .5, -14), chunk(x, y - r * .75, r * .56, 6), chunk(x + r * .1, y - r * .08, r * .42, 60)].join('')
const mouthpiece = (x, y, a, z = 1) => T(`translate(${x} ${y}) rotate(${a}) scale(${z})`, turned(0, .25, [[2.9, -5], [3.4, -2], [2.3, 1]], { w: 1.4 }), turned(0, .25, [[1.7, -15], [1.6, -11], [2.6, -6]], { w: 1.4 }), turned(0, .25, [[2.5, -17], [2.5, -15]], { w: 1.4, dark: 2, hi: 0 }), turned(0, .25, [[1.1, -26], [1.3, -22], [2.1, -17.5]], { w: 1.4 }), turned(0, .25, [[1.7, -27.5], [1.4, -26]], { w: 1.3, dark: 2, hi: 0 }))

seed(3)
const f = T('translate(5 15) scale(.9) rotate(-4 50 50)',
  smoke([[44, 0, .6], [39, -9, 2.4], [32.5, -13, 3.4], ...spiral(33.5, -21, 6.3, 1.2, 150, 1.15, 3.6, .7)], { flow: [] }),
  smoke([[45, 4, .8], [42, -4, 4.4], [46, -13, 7.4], [56, -18.5, 7], ...spiral(54.5, -29, 9.4, 1.8, 35, -1.2, 6.4, .8)], { flow: [.24, -.06] }),
  // foot + flask
  turned(45, k, [[17, 95], [19, 98]], { dark: 2, hi: 0 }),
  turned(45, k, [[6.5, 60], [7, 65], [15, 74], [20.5, 84], [16, 95]], { dark: 1, step: 1.7, reach: 46, lines: [[.3, 1.3, 1], [.36, .7, 1]] }),
  // stem
  turned(45, k, [[7.6, 57], [8.2, 59.5], [7.6, 62]], { lines: [] }),
  turned(45, k, [[3.6, 45], [6.6, 50], [5.4, 57]], { flutes: 5 }),
  turned(45, k, [[5.2, 43], [5.2, 45.5]], { dark: 2, hi: 0 }),
  turned(45, k, [[2.8, 31], [4.9, 36.5], [2.9, 43]], {}),
  turned(45, k, [[4, 28.5], [4, 31]], { dark: 2, hi: 0 }),
  // tray
  turned(45, k, [[17, 25], [10, 27.5], [4, 29]], { w: 1.8, step: 1.2 }), disc(45, 24.6, 17.5, k, 2), disc(45, 24.9, 13, k, 1),
  // bowl
  turned(45, k, [[3.6, 19], [4.2, 25]], { dark: 2, hi: 0 }),
  turned(45, k, [[8.6, 9.5], [8, 14], [3.8, 19.5]], { flutes: 5 }), disc(45, 9.3, 9, k, 1.8, '@i'), heap(45, 10, 7),
  // hose
  hose([[51, 52, 3.4], [60, 46, 3.8], [74, 37, 4.2], [89, 45, 4.4], [92, 64, 4.6], [80, 80, 4.8], [58, 88, 5], [32, 90, 5], [12, 86, 4.6], [4, 74, 4], [6, 62, 3.4]], { halo: [[.48, .78]] }),
  T('translate(52.5 51.5) rotate(62)', turned(0, .25, [[2.4, -5], [3, -2.5], [2.2, 1]], { w: 1.4 })),
  mouthpiece(6.5, 62, 12))

seed(5)
// sandworm hose
const wp = [[36, 60, 4], [22, 54, 5], [8, 60, 6.5], [3, 77, 8.5], [18, 91, 11], [47, 96, 13.5], [77, 93, 16.5], [98, 78, 20], [102, 54, 24], [95, 33, 27], [86, 20, 25]]
/** open sandworm mouth: a thick lip round a ring of long baleen teeth and a black throat */
const maw = (x, y, a, R, q = .72, n = 34, w = 2) => { const p = (u, r) => `${(r * R * Math.cos(u)).toFixed(2)} ${(r * R * q * Math.sin(u)).toFixed(2)}`
  return T(`translate(${x} ${y}) rotate(${a})`, O(circ(0, 0, R, R * q), w), I(circ(0, 0, R * .84, R * q * .82)),
    C(range(n, (i) => { const t = i / n * 2 * Math.PI, h = Math.PI / n * .62, e = i % 2 ? .4 : .5; return `M${p(t + h, .85)}L${p(t + h * .5, .62)}L${p(t, e)}L${p(t - h * .5, .62)}L${p(t - h, .85)}Z` }))) }
const g = T('translate(1 7) scale(.94)',
  hose(wp, { gap: 5.6, thick: .5, side: -1, from: 0, to: .33, bump: .1 }),
  turned(46, k, [[15, 88], [17, 91]], { dark: 2, hi: 0 }),
  turned(46, k, [[6, 56], [7, 60], [17, 70], [19, 79], [14, 88]], { dark: 1, step: 1.7, reach: 46, lines: [[.36, 1.3, 1], [.42, .7, 1]] }),
  turned(46, k, [[7.4, 53], [8, 55], [7.2, 58]]),
  turned(46, k, [[3.4, 39], [6.4, 46], [5, 53]], { flutes: 5 }),
  turned(46, k, [[5, 36.5], [5, 39.5]], { dark: 2, hi: 0 }),
  turned(46, k, [[2.8, 26], [4.6, 31], [3, 36.5]]),
  turned(46, k, [[15, 21], [9, 23.5], [3.8, 26]], { step: 1.2 }), disc(46, 20.6, 15.5, k, 2), disc(46, 20.9, 11.5, k, 1),
  turned(46, k, [[3.6, 15], [4.2, 21]], { dark: 2, hi: 0 }),
  turned(46, k, [[8.6, 5], [8, 10], [3.8, 15.5]], { flutes: 5 }), disc(46, 4.8, 9, k, 1.8, '@i'), heap(46, 5.5, 7),
  hose(wp, { gap: 5.6, thick: .5, side: -1, from: .33, to: 1, halo: [[0, .5]], lean: .3, bump: .1, shade: .16, n: 400 }),
  maw(84.5, 18, -30, 13.6, .82))

seed(8)
// smoke becomes an eye
const h = T('translate(-2 4)',
  T('translate(7 1) scale(.88)', O('M11 13.5Q28 -5 51 -5Q76 -5 93 14Q76 30 53 30Q30 30 11 13.5Z', 2.6),
  I(circ(53, 11.5, 15.5)), C(range(22, (i) => { const a = i / 22 * 2 * Math.PI, q = (r, d) => `${(53 + r * Math.cos(a + d)).toFixed(1)} ${(11.5 + r * Math.sin(a + d)).toFixed(1)}`; return Math.sin(a) < -.45 ? '' : `M${q(13.6, .07)}L${q(9, 0)}L${q(13.6, -.07)}Z` })), C(circ(47.5, 7.5, 3.2)),
  `<path d="M11 13.5Q28 -5 51 -5Q76 -5 93 14Q76 3.5 52 3.5Q28 3.5 11 13.5Z" fill="@i" stroke="@i" stroke-width="1.4"/>`),
  smoke([[36, 51, 1], [32, 45, 5], [38, 36.5, 7], [55, 31.5, 7.4], [74, 28.5, 7], [88, 19.5, 6.4], ...spiral(100, 19.5, 7.6, 1.4, 235, 1.2, 5.6, .8)], { flow: [.14] }),
  smoke([[97, 7, .8], [80, -5.5, 5], [54, -11.5, 8.4], [28, -5, 7.4], [13, 8, 6], ...spiral(0, 6, 7.8, 1.4, 60, 1.2, 5.4, .8)], { flow: [.14] }),
  turned(36, k, [[13, 96], [15, 99]], { dark: 2, hi: 0 }),
  turned(36, k, [[5, 72], [6, 76], [15, 84], [13, 96]], { dark: 1, step: 2, reach: 48 }),
  turned(36, k, [[2.6, 62], [5.6, 68], [5, 73]], { flutes: 4 }),
  turned(36, k, [[11, 59], [6, 61], [3, 62.5]], { step: 1.2 }), disc(36, 58.6, 11.5, k, 1.8),
  turned(36, k, [[6.4, 50], [6, 53], [3, 58]], { flutes: 4 }), disc(36, 50, 6.6, k, 1.6, '@i'),
  hose([[40, 70, 3.2], [54, 62, 3.8], [70, 66, 4.2], [74, 80, 4.4], [70, 92, 4.4], [79, 99, 4.2], [89, 94, 3.8], [92.6, 84, 3.4], [92.8, 79, 3.4]], {}), mouthpiece(92.8, 80, 10, .86))

seed(11)
const ring2 = (x, y, r) => S(circ(x, y, r), 0)
const ii = T('translate(-3 3) scale(.95)',
  hose([[52, 37, 3.4], [68, 32, 4], [82, 42, 4.6], [87, 62, 5], [87, 85, 5], [96, 97, 5], [105, 88, 4.6], [106, 72, 4], [106, 65, 4]], {}), T('translate(53 37) rotate(72)', turned(0, .25, [[2.6, -6], [3.2, -3], [2.4, 1]], { w: 1.4 })), mouthpiece(106, 66, 2, 1.05),
  turned(44, k, [[17, 94], [20, 98]], { dark: 2, hi: 0 }),
  O('M37 46Q38 50 32 53C16 59 8 67 9 77C10 87 18 93 26 95Q44 100 62 95C70 93 78 87 79 77C80 67 72 59 56 53Q50 50 51 46Z', 2.4),
  I('M34 55C20 60 13 68 13 77C13 85 20 90 28 92Q44 96 60 92C68 90 75 85 75 77C75 68 68 60 54 55Q44 58 34 55Z'),
  C(circ(57, 66, 4.6)), C(circ(64.5, 73, 2.2)),
  // far dune, worm, near dune
  C('M43 81Q53 73 62 76Q69 74 74.4 79Q72.5 86 64 89.5Z'), `<path d="M62 76Q69 74 75 79Q72.5 86 64 90Q68 82 62 76Z" fill="@i"/>`,
  C('M62 76Q69 74 74.4 79Q71.5 78 68.6 79.5Q66 76.6 62 76Z'),
  hose([[29, 86, 12.5], [27, 77, 12], [31, 68, 11.6], [38.5, 65.5, 11.2], [44.5, 70, 11.4]], { gap: 3, w: 1.2 }), maw(45, 71.5, -50, 7.2, .7, 13, .9),
  O('M14 82Q24 80 33 84Q44 89 58 84.5Q66 82 72 83.5Q68 89.5 60 91.4Q44 95 28 91.4Q18 89 14 82Z', .8),
  I('M33 84Q44 89 58 84.5Q50 91 38 92.6Q41 88 33 84Z'),
  turned(44, k, [[7.8, 43], [8.4, 45.5], [7.6, 48]]),
  turned(44, k, [[3.6, 31], [6.6, 37], [5.2, 43]], { flutes: 5 }),
  turned(44, k, [[16, 24], [9, 27], [4, 30]], { step: 1.2 }), disc(44, 23.6, 16.5, k, 2), disc(44, 23.9, 12.4, k, 1),
  turned(44, k, [[3.6, 18], [4.2, 24]], { dark: 2, hi: 0 }),
  turned(44, k, [[8.8, 8], [8.2, 13], [3.8, 18.5]], { flutes: 5 }), disc(44, 7.8, 9.2, k, 1.8, '@i'), heap(44, 8.5, 7.2),
  )
export default [
  { name: 'spiceaddict-f', side: 'good', body: f, note: 'An ornate water pipe with lumps of spice burning in the bowl and the hose looped round the glass; the pipe is this script\'s idea, not a film prop.' },
  { name: 'spiceaddict-g', side: 'good', body: h, note: 'Smoke from the spice pipe curls into a wide-open eye, for the visions; the pipe is invented, the eye nods to the spice-blue eyes of the films.' },
  { name: 'spiceaddict-h', side: 'good', body: g, note: 'A water pipe whose hose swells into a sandworm with the round, bristling mouth seen in the films; the pipe itself is invented.' },
  { name: 'spiceaddict-i', side: 'good', body: ii, note: 'A water pipe whose glass holds a vision of Arrakis: dunes, two moons and a rising sandworm; the pipe is invented, the worm is from the films.' }]
