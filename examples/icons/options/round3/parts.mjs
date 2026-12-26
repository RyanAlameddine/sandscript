import * as K from '../ink.mjs'
const n1 = (n) => Math.round(n * 100) / 100
/** Smooth closed or open path through points [[x,y],...]; a third value of 1 makes a sharp corner. */
export const curve = (p, closed = true) => {
  const n = p.length, g = (i) => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]
  let d = `M${n1(p[0][0])} ${n1(p[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2), k = 1 / 6
    const u = b[2] ? [0, 0] : [(c[0] - a[0]) * k, (c[1] - a[1]) * k], v = c[2] ? [0, 0] : [(e[0] - b[0]) * k, (e[1] - b[1]) * k]
    d += `C${n1(b[0] + u[0])} ${n1(b[1] + u[1])} ${n1(c[0] - v[0])} ${n1(c[1] - v[1])} ${n1(c[0])} ${n1(c[1])}` }
  return d + (closed ? 'Z' : '')
}
/** Atreides hawk in a disc of radius 10 about 0,0: wings swept up round the rim, head turned left, fanned tail. Cream on ink. */
export const hawk = () => {
  const wing = curve([[1.6,-1.2],[3.4,-3.6],[4.2,-6.6],[4.0,-8.6,1],[6.0,-7.2],[6.3,-6.0,1],[7.7,-5.0],[7.7,-3.6,1],[8.8,-2.2],[8.4,-1.0,1],[8.9,.6],[7.9,1.4,1],[8,3],[6.6,3.2,1],[6.0,4.7],[4.8,4.1,1],[3.2,4.4],[2,2.6]])
  const cuts = K.C('') + ['M3.2 1.4Q6 .8 5.7 -5.4','M3.4 2.2Q7 1.6 7.2 -3','M3.4 3Q6.6 3 7.8 .4'].map((d) => K.L(d, .62)).join('')
  const w = K.C(wing) + cuts
  const body = curve([[-.2,-7.4],[1.5,-6.6],[1.7,-5],[1.2,-3.6],[2.4,-1.6],[2.6,1],[1.5,3.8],[2.4,5.6],[3.6,8.0,1],[2,7.6],[1.5,8.8,1],[.6,8],[0,9.2,1],[-.6,8],[-1.5,8.8,1],[-2,7.6],[-3.6,8.0,1],[-2.4,5.6],[-1.5,3.8],[-2.6,1],[-2.4,-1.6],[-1.2,-3.4],[-1.4,-4.8],[-2.6,-4.9],[-3.3,-3.7,1],[-3.6,-5.2],[-2.8,-6.3],[-1.5,-7.2]])
  return w + K.T('scale(-1 1)', w) + `<path d="${body}" fill="@c" stroke="@i" stroke-width=".7"/>` + K.L('M-2.1 -6.1L-.6 -5.8', .7) + K.dots([-.9, -5.6, .42]) +
    K.L('M-1.2 -1.4Q0 -.4 1.2 -1.4M-1.4 .4Q0 1.5 1.4 .4M-1 2.2Q0 3 1 2.2M-.9 5L-1.4 7M.9 5L1.4 7M0 5V7.4', .55)
}
/** Wax seal of stamp radius 10: a puddle with a raised lip, lit from the upper left, that may run down in drips [x, length, width]. */
export const seal = (tf, { rad, inner = 10, drips = [], art = true, halo = 3.2 } = {}) => {
  const n = rad.length, at = (i, k = 1) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * rad[i] * k, Math.sin(a) * rad[i] * k] }
  const rim = curve(rad.map((_, i) => at(i)))
  const run = drips.map(([x, len, w]) => curve([[x - w * 2.1, 9], [x - w * .8, 13.8], [x - w * .55, 13 + len * .5], [x - w * .85, 13 + len * .8], [x - w * .8, 13.6 + len], [x, 14.4 + len], [x + w * .8, 13.6 + len], [x + w * .85, 13 + len * .8], [x + w * .5, 13 + len * .5], [x + w * .85, 13.8], [x + w * 2.1, 9]]))
  const all = [rim, ...run].join('')
  const shine = drips.map(([x, len, w]) => K.G(`${x - w * .1},14 ${x - w * .15},${13 + len * .5} ${x - w * .5},${13 + len * .8} ${x - w * .25},${13.4 + len}`, w * .5)).join('')
  // broken light on the lip: a long cut upper left, a short one after it, a thin echo lower right
  const arc = (a0, a1, r, w) => K.G(Array.from({ length: 6 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 5) * Math.PI / 180; return `${n1(Math.cos(a) * r)},${n1(Math.sin(a) * r)}` }).join(' '), w)
  return K.T(tf, `<path d="${all}" fill="@i" stroke="@c" stroke-width="${halo}"/>`, K.I(rim), run.map(K.I), shine,
    arc(172, 246, inner + 2.7, 2), arc(256, 282, inner + 2.6, 1.3), arc(300, 312, inner + 2.8, .9), arc(18, 62, inner + 2.8, .9),
    `<circle r="${inner + .6}" fill="@i" stroke="@c" stroke-width="1"/>`, art ? K.T(`scale(${inner / 10.4})`, hawk()) : '')
}
