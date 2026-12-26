import * as K from '../ink.mjs'
import { f, pen, edgeCuts, gTails, RAD, RAD2, RAD3 } from '../round3/draw-herald.mjs'
import { curve, seal, hawk } from '../round3/parts.mjs'
const { I, C, O, S, L, T, B, G, HI, HC, circ, range, reseed } = K
const ring = K.K
// ---- Herald: the unrolled decree with a quieter stamp
const paper = f.body + edgeCuts(f, .485, .6, 8, .985, .16)
const lines = (rows) => rows.map(([s, t1, n]) => pen(f, s, .024, .16, t1, n)).join('')
const top = [[.39, .5, 8], [.445, .86, 5]]
const F1 = paper + lines([...top, [.5, .84, 9], [.555, .8, 3]]) + seal('translate(71 72) rotate(-7) scale(.72)', { rad: RAD, drips: [[-3, 6, 2.4]], halo: 2.4 })
const inv = hawk().replaceAll('@c', '@x').replaceAll('@i', '@c').replaceAll('@x', '@i')
// stamped in ink, not wax: thin rings and a small hawk printed on the page
const print = (tf) => T(tf, C(circ(0, 0, 12)), L(circ(0, 0, 11), 1.5), T('scale(.92)', inv))
const F2 = paper + lines([...top, [.5, .84, 9], [.555, .8, 3]]) + print('translate(69 64) rotate(-7) scale(.95)')
const F3 = paper + lines([...top, [.5, .84, 9], [.555, .8, 3]]) +
  gTails([['M54 85C54 92 50 95 51 103L55 100L59 104C59 96 63 92 62 84Z', 0], ['M60 84C62 91 67 93 67 101L70 97L75 99C74 91 70 89 68 83Z', 0]]) + seal('translate(61 84) rotate(-7) scale(.62)', { rad: RAD2, halo: 2.4 })
// ---- the seal alone
const ROUND = [14.6, 14.9, 14.7, 14.4, 14.8, 15.1, 14.7, 14.5, 14.9, 15, 14.6, 14.5, 14.8, 15, 14.7, 14.5]
const S1 = seal('translate(50 50) rotate(-7) scale(3)', { rad: ROUND, halo: 1 })
const S2 = gTails([['M34 66C34 82 26 90 26 110L36 103L46 112C46 94 54 84 54 68Z', 0], ['M48 68C50 84 58 92 60 110L68 101L80 106C78 88 68 80 66 64Z', 0]]) + G('33,76 30,90 29,102', 1.8) + HI(47, 106, 50, 92, 55, 76, 185, 7, 9, 1.8) + G('55,78 62,92 65,102', 1.6) + HI(79, 103, 76, 88, 69, 74, 190, 7, 8, 1.6) +
  seal('translate(50 36) rotate(-7) scale(2.5)', { rad: RAD2, halo: 1.2 })
// broken: the two halves of the same seal pulled apart along one jagged line
const crack = [[52, -4], [47, 14], [54, 27], [45, 41], [53, 55], [46, 70], [51, 86], [47, 106]], cl = crack.map((p) => p.join(' ')).join('L')
const half = (id, d, tf) => `<clipPath id="${id}"><path d="${d}"/></clipPath>` + T(tf, `<g clip-path="url(#${id})">${seal('translate(50 50) rotate(-7) scale(2.9)', { rad: RAD3, halo: 1 })}</g>`)
const S3 = half('sl', `M-20 -4L${cl}L-20 106Z`, 'rotate(-7 50 100) translate(-4 0)') + half('sr', `M120 -4L${cl}L120 106Z`, 'rotate(8 50 100) translate(4 2)')
// lying at an angle, so the wax has a thick edge
const S4 = T('translate(50 46) rotate(-14) scale(1 .72)', range(9, (i) => T(`translate(0 ${16 - i * 2})`, `<g transform="scale(3)">${I(K.circ(0, 0, 14.6))}</g>`)), T('rotate(20)', seal('scale(3)', { rad: ROUND, halo: 1 }))) + HI(9, 62, 26, 83, 50, 87, 62, 5, 14, 1.7)
// pale wax: the hawk dark on cream
const wax = RAD3.map((r, i) => { const a = i / 16 * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r] })
const S5 = T('translate(50 50) rotate(-7) scale(2.9)', O(curve(wax), 1), L(circ(0, 0, 11), 1.2), T('scale(1)', inv)) + HC(83, 26, 92, 50, 77, 82, 186, 5, 22, 1.9) + HI(17, 28, 8, 52, 22, 78, 0, 4, 9, 1.6) + HI(27, 87, 50, 95, 74, 85, -90, 5, 12, 1.6)
// ---- Shaddam: the ship, with far quieter steps
const ball = (cy, R) => S(circ(50, cy, R + 1), 1.4) + ring(circ(50, cy, R - 1.5), 1.2)
const shine = C('M20 26C24.4 12 36 2.6 50 1.6C39 6 30.4 15 27.6 28C26.6 32.6 19.6 32 19.4 28.4Z') + HC(28, 27, 31.6, 12, 50, 1.8, 33, 10, 11, 1.7) + HC(86, 44, 86, 60, 72, 70, 190, 10, 9, 1.5)
const man = I('M50 44.6C51.6 44.6 52.4 45.7 52.4 47C52.4 48.2 51.9 49.2 51.2 49.7C54 50.4 55 52 55.4 54.4L57 66H43L44.6 54.4C45 52 46 50.4 48.8 49.7C48.1 49.2 47.6 48.2 47.6 47C47.6 45.7 48.4 44.6 50 44.6Z')
const door = (y) => { const w = 13 * (y - 17) / 45 + 3.6 * (62 - y) / 45 * 0; return C(`M${50 - w} ${y}L46.4 17H53.6L${50 + w} ${y}Z`) + I('M46.4 17H53.6L52 23H48Z') + HI(50 + w - 1, y - 4, 58, 40, 53.6, 20, 180, 5, 12, 1.3) }
const sh = (dx, dy, k, b) => T(`translate(${50 + dx} ${50 + dy}) scale(${k}) translate(-50 -50)`, b)
// F without steps: a tongue of light spills from the door on to the sand
const A1 = sh(0, 4, 1.12, ball(38, 40) + shine + door(74) + T('translate(50 66) scale(1.35) translate(-50 -66) translate(0 6)', man) + O('M35 74H65L78 88H22Z', 1.6) + I('M43.500 74H56.500L61 88H50Z') + G('24,87 32,80 37,75', 1))
// F with two thin steps, narrower than the ship
const A2 = sh(0, 4, 1.12, ball(38, 40) + shine + door(72) + T('translate(50 66) scale(1.3) translate(-50 -66) translate(0 5)', man) + O('M33 72H67L69 75H31Z', 1) + I('M31 75H69V77.500H31Z') + O('M27 77.500H73L75 80.500H25Z', 1) + I('M25 80.500H75V83.500H25Z'))
// I: the mirrored ship with the dunes in it
const edge = L('M31 16C36 22 42 28 48 28.700M66 12C71 18 78 24.200 85 24.500', 1.4)
const mirror = C('M15.2 26C21 28 26 23 32 16.6C37 22 42 27.6 48 28.6C55 27 60 21 66.6 12.6C71 18 78 24 84.8 24.4C84 44 69 57.6 50 57.6C31 57.6 16.6 44 15.2 26Z') + I('M32 16.6C37 22 42 27.6 48 28.6C45 31 41 32.4 37 32.8C38.6 28 36 22 32 16.6Z') + I('M66.6 12.6C71 18 78 24 84.8 24.4C84.6 28 84 31 83 33.6C79 34.6 75 34.4 71 33.4C73.4 27 70.6 19 66.6 12.6Z') +
  B('19,37 32,39.6 46,37 58,30.6 63,26', 2.2) + B('60,42 70,41.4 80,38.4', 2.2) + B('25,45.6 33,47 42,45.6', 2) + C('M22.4 6C28 -5.6 39 -11.8 50 -12C41 -8 34 -2 30.6 7C29 11 22.4 11.4 21.4 9C21 8 21.6 7.4 22.4 6Z') + HC(31.4, 6, 36, -5, 50, -11.8, 38, 9, 9, 1.7) + edge
const glass = ball(22, 37) + mirror
// hovering over open dunes, with its shadow under it
const B1 = sh(0, 7, 1.04, glass + S('M2 90C12 80 24 76 34 82C44 74 58 72 68 80C78 76 90 82 98 90C70 94 30 94 2 90Z', 1.4) + G('12,86 22,80 33,84', 1.8) + G('38,84 52,76 67,82', 2) + G('72,84 82,81 91,87', 1.6) + G('30,89 50,87 72,89', 1.3))
// the pyramid cut down to a low, wide slab under the ship
const B2 = sh(0, 7, 1.04, glass + O('M38 65H62L68 74H32Z', 2) + I('M54 65H62L68 74H56Z') + O('M20 74H80L88 82H12Z', 2) + I('M62 74H80L88 82H66Z') + HI(16, 81, 38, 81, 60, 81, -90, 4, 12, 1.4))
// a small far-off pyramid in front of a much larger ship
const B3 = sh(0, 2, 1.3, T('translate(0 24)', glass) + S('M50 63L66 84H34Z', 1.4) + C('M49 66L38 82.500H49Z') + range(3, (i) => L(`M${46 - i * 3} ${73 + i * 4}H50`, 1.100)) + I('M10 83.500C30 82 70 82 90 83.500 70 86 30 86 10 83.500Z'))
const H = (c, note, body) => ({ name: 'heraldofthechange-' + c, note, side: 'evil', body }), E = (c, note, body) => ({ name: 'shaddamiv-' + c, note, side: 'evil', body })
export default [H('k', 'F, wax seal at half the size', F1), H('l', 'F, stamped in ink', F2), H('m', 'F, small seal on ribbon', F3), H('n', 'clean round seal', S1), H('o', 'seal on ribbon', S2), H('p', 'broken seal', S3), H('q', 'thick seal at an angle', S4), H('r', 'pale wax', S5),
  E('k', 'F, no steps', A1), E('l', 'F, two thin steps', A2), E('m', 'I, hovering over dunes', B1), E('n', 'I, one low slab', B2), E('o', 'I, tiny pyramid', B3)]
