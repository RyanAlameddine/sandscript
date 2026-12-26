// Woodcut drawing kit that matches the official icons: ink outlines, cream insides, hatching.
// Shapes are painted in order. @i is ink, @c is cream, @h is a hole through to the page.
const n1 = (n) => Math.round(n * 10) / 10
let seedState = 1
export const reseed = (n) => { seedState = n * 7919 + 1 }
const rnd = () => ((seedState = (seedState * 16807) % 2147483647) / 2147483647)

export const I = (d) => `<path d="${d}" fill="@i"/>`
export const C = (d) => `<path d="${d}" fill="@c"/>`
export const H = (d) => `<path d="${d}" fill="@h"/>`
/** Cream shape with an ink outline. */
export const O = (d, w = 2.4) => `<path d="${d}" fill="@c" stroke="@i" stroke-width="${w}"/>`
/** Ink shape with a cream outline, to separate it from ink behind it. */
export const S = (d, w = 1.6) => `<path d="${d}" fill="@i" stroke="@c" stroke-width="${w}"/>`
export const L = (d, w = 2) => `<path d="${d}" fill="none" stroke="@i" stroke-width="${w}"/>`
export const K = (d, w = 1.4) => `<path d="${d}" fill="none" stroke="@c" stroke-width="${w}"/>`
export const T = (t, ...els) => `<g transform="${t}">${els.flat().join('')}</g>`
export const flip = (...els) => T('matrix(-1 0 0 1 100 0)', ...els)
export const both = (...els) => els.flat().join('') + flip(...els)
export const circ = (x, y, r, ry = r) => `M${n1(x - r)} ${n1(y)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`
export const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export const pol = (x, y, r, a) => [n1(x + r * Math.cos(a)), n1(y + r * Math.sin(a))]

const spline = (pts, per = 7) => {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    for (let j = 0; j < per; j++) {
      const t = j / per
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
    }
  }
  return [...out, pts.at(-1)]
}
/** A brush stroke through points "x,y x,y ...": tapers at both ends, or only at the end when `tail` is set. */
export const brush = (s, w = 3, tail = false) => {
  const p = spline(s.trim().split(/\s+/).map((q) => q.split(',').map(Number)))
  const side = (sign) => p.map(([x, y], i) => {
    const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)]
    const l = Math.hypot(bx - ax, by - ay) || 1, t = i / (p.length - 1)
    const h = (w / 2) * sign * (tail ? (1 - t) ** 0.7 : Math.sin(Math.PI * t) ** 0.7)
    return `${n1(x - ((by - ay) / l) * h)} ${n1(y + ((bx - ax) / l) * h)}`
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
export const B = (s, w, tail) => I(brush(s, w, tail))
export const G = (s, w, tail) => C(brush(s, w, tail))
/** Hatching: n tapered cuts starting on the curve a-c-b, pointing `deg`, about `len` long. */
export const hatch = (ax, ay, cx, cy, bx, by, deg, len, n, w = 1.5) => range(n, (i) => {
  const t = (i + 0.5) / n, q = (a, c, b) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b
  const x = q(ax, cx, bx), y = q(ay, cy, by), r = ((deg + rnd() * 8 - 4) * Math.PI) / 180, l = len * (0.55 + rnd() * 0.6)
  const px = -Math.sin(r) * w / 2, py = Math.cos(r) * w / 2
  return `M${n1(x + px)} ${n1(y + py)}L${n1(x + l * Math.cos(r))} ${n1(y + l * Math.sin(r))}L${n1(x - px)} ${n1(y - py)}Z`
})
export const HI = (...a) => I(hatch(...a))
export const HC = (...a) => C(hatch(...a))
/** Four-point glints of spice: [x, y, size] each. */
export const glint = (...ps) => ps.map(([x, y, r]) => I(`M${x} ${y - r}Q${x} ${y} ${x + r * 0.75} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r * 0.75} ${y}Q${x} ${y} ${x} ${y - r}Z`)).join('')
export const dots = (...ps) => I(ps.map(([x, y, r]) => circ(x, y, r)).join(''))

// Colours measured from the 174 official Trouble Brewing, Bad Moon Rising and Sects & Violets icons, top to bottom.
const RAMP = { good: ['#12a0c8', '#0a86bb', '#0670ae', '#0660a4'], evil: ['#a6171e', '#8d1118', '#7b0d13', '#6e0b10'] }
const DARK = { good: '#00499a', evil: '#4e0508' }
const PALE = { good: '#4fc0de', evil: '#c23a3d' }
/** The official art fills about 60% of its canvas; so does this. */
const FILL = 0.66

export const render = (side, seed, body) => {
  const paint = (i, c, h) => body.replaceAll('@i', i).replaceAll('@c', c).replaceAll('@h', h)
  const place = `translate(${n1(50 - 50 * FILL)} ${n1(50 - 50 * FILL)}) scale(${FILL})`
  const box = 'x="0" y="0" width="100" height="100"'
  const wear = `<feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="${seed}" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale=".55" xChannelSelector="R" yChannelSelector="G"`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">
<defs>
<linearGradient id="ramp" gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="82">${RAMP[side].map((c, i) => `<stop offset="${n1(i / 3)}" stop-color="${c}"/>`).join('')}</linearGradient>
<filter id="wear" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">${wear}/></filter>
<filter id="blots" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".075" numOctaves="5" seed="${seed + 11}" result="n"/>
<feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 0 0 0 -5.1" result="a"/><feFlood flood-color="${DARK[side]}" flood-opacity=".6"/><feComposite in2="a" operator="in" result="dark"/>
<feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 0 0 -5.4" result="b"/><feFlood flood-color="${PALE[side]}" flood-opacity=".4"/><feComposite in2="b" operator="in" result="pale"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="pale"/><feMergeNode in="dark"/></feMerge>
</filter>
<filter id="card" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">
${wear} result="art"/>
<feMorphology in="art" operator="dilate" radius=".55" result="fat"/><feGaussianBlur in="fat" stdDeviation=".18" result="soft"/>
<feFlood flood-color="#fbfaf5"/><feComposite in2="soft" operator="in" result="rim"/>
<feTurbulence type="fractalNoise" baseFrequency=".1" numOctaves="4" seed="${seed + 3}" result="n"/><feColorMatrix in="n" values="0 0 0 0 .84 0 0 0 0 .82 0 0 0 0 .76 0 0 2.6 0 -1.35" result="s"/><feComposite in="s" in2="art" operator="in" result="stain"/>
<feGaussianBlur in="fat" stdDeviation=".9"/><feOffset dx=".5" dy=".8"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .14 0 0 0 0 .08 0 0 0 .42 0" result="shadow"/>
<feMerge><feMergeNode in="shadow"/><feMergeNode in="rim"/><feMergeNode in="art"/><feMergeNode in="stain"/></feMerge>
</filter>
<mask id="shape" maskUnits="userSpaceOnUse" ${box}><g transform="${place}" stroke-linejoin="round" stroke-linecap="round">${paint('#fff', '#fff', '#000')}</g></mask>
<mask id="line" maskUnits="userSpaceOnUse" ${box}><g filter="url(#wear)"><g transform="${place}" stroke-linejoin="round" stroke-linecap="round">${paint('#fff', '#000', '#000')}</g></g></mask>
</defs>
<g filter="url(#card)"><g mask="url(#shape)"><path d="M0 0h100v100H0z" fill="#f1ede2"/></g></g>
<g mask="url(#line)"><g filter="url(#blots)"><path d="M0 0h100v100H0z" fill="url(#ramp)"/></g></g>
</svg>
`
}
