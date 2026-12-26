// Draws the homebrew icons as SVG. Run: node examples/icons/build.mjs
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const r2 = (n) => Math.round(n * 100) / 100
/** A tapered brush stroke from a to b, bending through c, `w` thick in the middle. */
const lens = (x1, y1, cx, cy, x2, y2, w = 3) => {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = (-(y2 - y1) / len) * w
  const ny = ((x2 - x1) / len) * w
  return `M${x1} ${y1}Q${r2(cx + nx)} ${r2(cy + ny)} ${x2} ${y2}Q${r2(cx - nx)} ${r2(cy - ny)} ${x1} ${y1}Z`
}
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * 2 * Math.PI) / n, i)).join('')
const polar = (cx, cy, r, a) => `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`

const INK = { good: '#1a82d0', evil: '#a5161c' }
const DEEP = { good: '#0b4a94', evil: '#5f070b' }
const LIGHT = { good: '#5cc3f2', evil: '#d8423f' }
const CREAM = '#f5eedd'

/**
 * ink: path data filled with the side colour. cream: path data filled off-white. cut: path data removed from the ink.
 * The filter roughens the edge, mottles the colour, and adds the off-white rim and soft shadow.
 */
const svg = (side, seed, { ink, cream = '', cut = '', inkTop = '', creamTop = '' }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">
<defs>
<filter id="ink" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="4" seed="${seed + 11}" result="blot"/>
<feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -1.75" result="darkMask"/>
<feFlood flood-color="${DEEP[side]}" flood-opacity=".85"/><feComposite in2="darkMask" operator="in" result="dark"/>
<feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -4 0 0 1.6" result="lightMask"/>
<feFlood flood-color="${LIGHT[side]}" flood-opacity=".75"/><feComposite in2="lightMask" operator="in" result="light"/>
<feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="${seed + 5}" result="grain"/>
<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 5 0 -2.9" result="pitMask"/>
<feFlood flood-color="${DEEP[side]}" flood-opacity=".55"/><feComposite in2="pitMask" operator="in" result="pits"/>
<feMerge result="marks"><feMergeNode in="light"/><feMergeNode in="dark"/><feMergeNode in="pits"/></feMerge>
<feComposite in="marks" in2="SourceAlpha" operator="in" result="clipped"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="clipped"/></feMerge>
</filter>
<filter id="paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="${seed + 2}" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 .62  0 0 0 0 .55  0 0 0 0 .44  0 0 3 0 -1.5" result="stain"/>
<feComposite in="stain" in2="SourceAlpha" operator="in" result="clipped"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="clipped"/></feMerge>
</filter>
<filter id="rim" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="${seed}" result="edge"/>
<feDisplacementMap in="SourceGraphic" in2="edge" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="art"/>
<feMorphology in="art" operator="dilate" radius="1.3" result="fat"/>
<feFlood flood-color="${CREAM}"/><feComposite in2="fat" operator="in" result="rimFill"/>
<feGaussianBlur in="fat" stdDeviation="1.2"/><feOffset dy="1"/><feColorMatrix type="matrix" values="0 0 0 0 .25  0 0 0 0 .16  0 0 0 0 .1  0 0 0 .45 0" result="shadow"/>
<feMerge><feMergeNode in="shadow"/><feMergeNode in="rimFill"/><feMergeNode in="art"/></feMerge>
</filter>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><path d="M0 0h100v100H0z" fill="#fff"/><path d="${cut}" fill="#000"/></mask>
</defs>
<g filter="url(#rim)">
<g filter="url(#paper)"><path d="${cream}" fill="${CREAM}"/></g>
<g filter="url(#ink)"><g mask="url(#m)">${[].concat(ink).map((d) => `<path d="${d}" fill="${INK[side]}" fill-rule="evenodd"/>`).join('')}</g><path d="${inkTop}" fill="${INK[side]}"/></g>
<g filter="url(#paper)"><path d="${creamTop}" fill="${CREAM}"/></g>
</g>
</svg>
`

const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const ellipse = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`

const ring = (cx, cy, r1, r2) => circle(cx, cy, r1) + circle(cx, cy, r2)
const mirror = (d) => d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, c, nums) => c + nums.trim().split(/[\s,]+/).map((n, i) => (i % 2 === 0 ? r2(100 - Number(n)) : n)).join(' '))

const ICONS = {
  // The pain box, with the fire inside it.
  reverendmother: ['good', 2, {
    ink: ['M20 46H68V92H20Z', 'M20 46 34 32H82L68 46Z', 'M68 46 82 32V78L68 92Z',
      lens(34, 28, 30, 16, 40, 4, 3.4), lens(50, 28, 56, 14, 50, 2, 4), lens(66, 28, 72, 18, 66, 8, 3)],
    cut: lens(20, 46, 44, 47, 68, 46, 0.9) + lens(68, 46, 69, 70, 68, 92, 0.9) + lens(68, 46, 75, 39, 82, 32, 0.8) + ellipse(44, 69, 13, 14),
    inkTop: ellipse(44, 70, 8.5, 9.5)
  }],
  // A spice pipe, and the visions it brings.
  spiceaddict: ['good', 9, {
    ink: ['M8 52H42L39 78C38 87 12 87 11 78Z', 'M37 66 90 38 94 46 39 76Z',
      lens(17, 46, 6, 34, 19, 20, 2.8), lens(26, 45, 39, 29, 25, 10, 3.2), lens(35, 46, 47, 36, 41, 22, 2.4),
      circle(14, 12, 2.6) + circle(34, 5, 2.2) + circle(47, 15, 2)],
    cut: lens(11, 58, 25, 62, 40, 58, 1.3) + lens(78, 43, 81, 47, 82, 52, 1.5) + lens(50, 58, 53, 62, 54, 67, 1.3)
  }],
  // The Duke's false tooth, and the gas it held.
  martyr: ['good', 31, {
    ink: ['M32 22C38 16 45 21 50 21 55 21 62 16 68 22 78 30 75 48 70 58 66 67 67 90 60 92 54 93 56 70 50 70 44 70 46 93 40 92 33 90 34 67 30 58 25 48 22 30 32 22Z',
      circle(16, 18, 5.5) + circle(26, 9, 4) + circle(84, 16, 6) + circle(73, 7, 3.6) + circle(91, 30, 3.4) + circle(8, 32, 3)],
    cut: lens(36, 28, 32, 40, 37, 54, 2.2) + lens(50, 26, 52, 32, 49, 38, 1.2) + 'M58 36 64 40 60 46 66 52 62 55 55 47 59 42 54 39Z'
  }],
  // The Suk diamond, its conditioning broken.
  dryueh: ['good', 17, {
    ink: ['M50 4 90 50 50 96 10 50Z', 'M50 34 64 50 50 66 36 50Z'],
    cut: 'M50 19 77 50 50 81 23 50Z' + 'M58 4 66 20 59 27 70 36 84 30 88 40 68 46 52 30 58 18 52 8Z',
    inkTop: 'M50 34 64 50 50 66 36 50Z' + 'M78 12 84 16 80 22 74 18Z'
  }],
  // A crate of spice that never reached the Guild.
  smuggler: ['good', 23, {
    ink: ['M16 46H84V92H16Z', 'M22 46C27 30 38 20 48 24 54 14 70 22 78 46Z',
      circle(12, 34, 2.6) + circle(88, 30, 3) + circle(80, 14, 2.4) + circle(22, 16, 3) + circle(50, 8, 2.6) + circle(92, 46, 2)],
    cut: 'M22 52H78V86H22Z' + lens(30, 44, 38, 34, 48, 30, 1.3) + lens(56, 40, 62, 32, 68, 34, 1.2),
    cream: 'M22 52H78V86H22Z',
    inkTop: 'M22 52 28 52 78 80V86H72L22 58Z' + 'M78 52 72 52 22 80V86H28L78 58Z' + 'M46 52H54V86H46Z'
  }],
  // Eyes of the Ibad: blue within blue.
  kwisatzhaderach: ['good', 6, {
    ink: ['M4 54C22 30 78 30 96 54 78 78 22 78 4 54Z',
      around(7, (a, i) => { const t = Math.PI + 0.5 + (i * (Math.PI - 1)) / 6; return 'M' + polar(50, 54, 32, t - 0.07) + 'L' + polar(50, 54, i % 2 ? 42 : 50, t) + 'L' + polar(50, 54, 32, t + 0.07) + 'Z' })],
    cut: 'M15 54C28 39 72 39 85 54 72 69 28 69 15 54Z',
    cream: 'M15 54C28 39 72 39 85 54 72 69 28 69 15 54Z',
    inkTop: circle(50, 54, 13.5),
    creamTop: lens(42, 50, 44, 46, 49, 45, 1.6)
  }],
  // Regrown flesh, curled in its tank.
  ghola: ['good', 12, {
    ink: [ring(50, 50, 44, 37), circle(45, 40, 12), 'M35 46C28 60 36 78 52 78 66 78 72 64 62 58 64 66 56 70 50 66 44 62 46 54 54 50Z',
      circle(72, 30, 3) + circle(78, 44, 2) + circle(66, 20, 2) + circle(26, 72, 2.4)],
    cut: lens(40, 38, 44, 36, 48, 39, 1.6) + lens(38, 60, 40, 68, 48, 73, 1.2)
  }],
  // A hunter-seeker, hanging in the dark.
  piterdevries: ['evil', 5, {
    ink: [lens(8, 94, 44, 52, 92, 6, 5.5), 'M20 70 8 66 14 78Z' + 'M30 80 34 92 22 86Z', ring(70, 30, 15, 11.5),
      lens(4, 60, 14, 52, 26, 46, 1.2) + lens(40, 96, 48, 86, 54, 74, 1.2)],
    cut: lens(30, 74, 33, 71, 36, 68, 3.2) + lens(42, 62, 45, 59, 48, 56, 3.2) + circle(70, 30, 3.2)
  }],
  // A Navigator adrift in its tank of spice gas.
  guildnavigator: ['evil', 14, {
    ink: ['M27 4H73V13H27Z', 'M23 87H77V96H23Z', 'M29 13H71V87H29Z'],
    cut: 'M35 18H65V82H35Z',
    cream: 'M35 18H65V82H35Z',
    inkTop: ellipse(50, 40, 12.5, 14.5) + 'M43 50C40 60 44 68 50 72 56 76 60 72 57 67 54 70 51 66 52 60 53 56 56 53 57 50Z' +
      lens(37, 24, 41, 21, 45, 25, 1.2) + lens(55, 77, 59, 74, 63, 78, 1.2) + lens(37, 74, 40, 72, 43, 75, 1) + lens(56, 23, 59, 21, 62, 24, 1),
    creamTop: lens(41, 37, 45, 43, 47, 45, 2.6) + lens(59, 37, 55, 43, 53, 45, 2.6)
  }],
  // The housekeeper's keys.
  shadoutmapes: ['good', 27, {
    ink: [ring(50, 20, 15, 9.5), 'M47 32H53V90H47Z' + 'M53 72H63V77H53Z' + 'M53 81H60V90H53Z',
      'M40 31 45.5 33 30 84 24.5 82Z' + 'M27 68 17 65 15.5 70 25.5 73Z' + 'M25 76 17 73.5 15 79 23 82Z',
      'M60 31 54.5 33 70 84 75.5 82Z' + 'M73 68 83 65 84.5 70 74.5 73Z'],
    cut: circle(50, 40, 1.6) + circle(40.5, 40, 1.4) + circle(59.5, 40, 1.4)
  }],
  // One mask, two faces.
  scytale: ['evil', 19, {
    ink: 'M50 6C73 6 84 25 84 46 84 71 67 94 50 94 33 94 16 71 16 46 16 25 27 6 50 6Z',
    cut: 'M53 12C69 14 78 29 78 46 78 67 65 85 53 88Z' + lens(25, 44, 35, 36, 46, 44, 3.6) + lens(30, 68, 39, 77, 47, 70, 2),
    cream: 'M53 12C69 14 78 29 78 46 78 67 65 85 53 88Z',
    inkTop: lens(56, 44, 65, 50, 74, 42, 3.4) + lens(55, 74, 62, 66, 70, 72, 1.9) + lens(63, 52, 64, 58, 62, 63, 1.1),
    creamTop: lens(37, 50, 36, 56, 38, 61, 1.1)
  }],
  // Maker hooks, to call a ride.
  wormrider: ['good', 4, {
    ink: ['M14 91 21 96 62 24 55 20Z', 'M54 22C62 4 90 4 92 26 93 37 84 44 75 40 82 35 84 28 80 22 75 15 66 18 62 26Z',
      mirror('M14 91 21 96 62 24 55 20Z'), mirror('M54 22C62 4 90 4 92 26 93 37 84 44 75 40 82 35 84 28 80 22 75 15 66 18 62 26Z')],
    cut: lens(19, 80, 23, 82, 27, 85, 1.5) + lens(23, 73, 27, 75, 31, 78, 1.5) + lens(81, 80, 77, 82, 73, 85, 1.5) + lens(77, 73, 73, 75, 69, 78, 1.5) +
      lens(44, 44, 47, 50, 44, 56, 1.2)
  }],
  // The Truthsayer's veil.
  truthsayer: ['good', 8, {
    ink: ['M39 3H61L66 32H34Z', 'M30 37H70L87 97H13Z', lens(24, 36, 50, 30, 76, 36, 3.2)],
    cut: 'M39 45H61L69 90H31Z' + lens(40, 9, 50, 12, 60, 9, 1.1) + lens(37, 24, 50, 27, 63, 24, 1.1),
    cream: 'M39 45H61L69 90H31Z',
    inkTop: lens(45, 45, 43, 68, 41, 90, 0.8) + lens(50, 45, 50, 68, 50, 90, 0.8) + lens(55, 45, 57, 68, 59, 90, 0.8) +
      lens(38, 54, 50, 56, 62, 54, 0.8) + lens(36, 64, 50, 66, 64, 64, 0.8) + lens(34, 74, 50, 76, 66, 74, 0.8) + lens(33, 83, 50, 85, 67, 83, 0.8)
  }],
  // A spice bloom, freely given.
  chani: ['good', 13, {
    ink: [around(6, (a) => { const t = a - Math.PI / 2; const [x, y] = polar(50, 52, 38, t).split(' ').map(Number); return lens(50, 52, (50 + x) / 2, (52 + y) / 2, x, y, 13) }),
      circle(50, 52, 11), circle(12, 20, 3) + circle(88, 20, 3) + circle(8, 62, 2.4) + circle(92, 62, 2.4) + circle(28, 94, 2.6) + circle(72, 94, 2.6)],
    cut: around(6, (a) => { const t = a - Math.PI / 2; return lens(...polar(50, 52, 14, t).split(' ').map(Number), ...polar(50, 52, 22, t).split(' ').map(Number), ...polar(50, 52, 31, t).split(' ').map(Number), 1.4) }) + ring(50, 52, 8.5, 5.5).replace(/Z$/, 'Z'),
    inkTop: circle(50, 52, 5.5)
  }],
  // The mouse whose shadow lies on the second moon.
  muaddib: ['good', 29, {
    ink: circle(50, 50, 44),
    cut: ellipse(46, 60, 16, 11) + circle(64, 50, 8) + 'M70 49 79 53 70 56Z' + ellipse(60, 38, 3.4, 8) + ellipse(68, 39, 3.2, 7) +
      lens(32, 62, 18, 60, 14, 44, 1.5) + 'M40 66 34 80 50 80 50 77 41 77 46 68Z' + 'M56 68 58 78 66 78 66 75 61 75 60 67Z' +
      circle(26, 28, 4) + circle(78, 24, 2.6) + circle(82, 70, 3.4),
    inkTop: circle(66, 48, 1.4)
  }],
  // The maw of the Maker.
  shaihulud: ['good', 10, {
    ink: [ring(50, 50, 45, 35), circle(50, 50, 7)],
    inkTop: around(30, (a, i) => 'M' + polar(50, 50, 36, a - 0.085) + 'L' + polar(50, 50, [13, 22, 17][i % 3], a) + 'L' + polar(50, 50, 36, a + 0.085) + 'Z')
  }],
  // The Emperor's decree, sealed.
  heraldofthechange: ['evil', 16, {
    ink: ['M10 6H90V20H10Z', 'M20 18H80V72H20Z', 'M10 66H90V80H10Z', 'M44 78H56L60 98 50 91 40 98Z'],
    cut: 'M26 24H74V62H26Z' + lens(14, 13, 50, 11, 86, 13, 1) + lens(14, 73, 50, 71, 86, 73, 1),
    cream: 'M26 24H74V62H26Z',
    inkTop: lens(31, 31, 50, 29, 69, 31, 1) + lens(31, 38, 50, 36, 69, 38, 1) + lens(31, 45, 46, 43, 60, 45, 1) + circle(58, 54, 6.5),
    creamTop: lens(55, 54, 58, 51, 61, 54, 1)
  }],
  // The Mentat's parasol.
  thufirhawat: ['good', 20, {
    ink: ['M4 50C8 24 28 8 50 8 72 8 92 24 96 50 89 43 80 43 73 50 66 43 57 43 50 50 43 43 34 43 27 50 20 43 11 43 4 50Z',
      'M48.3 2H51.7V86H48.3Z', 'M48.3 84C48.3 98 66 98 66 86L62.6 86C62.6 93.5 51.7 93.5 51.7 84Z'],
    cut: lens(50, 9, 34, 22, 27, 49, 1.3) + lens(50, 9, 66, 22, 73, 49, 1.3) + lens(50, 9, 20, 18, 5, 48, 1) + lens(50, 9, 80, 18, 95, 48, 1)
  }],
  // The Golden Lion Throne's crown.
  shaddamiv: ['evil', 22, {
    ink: ['M14 76 8 32 29 52 38 18 50 48 62 18 71 52 92 32 86 76Z', 'M12 80H88V93H12Z',
      circle(8, 27, 4.5) + circle(38, 13, 4.5) + circle(62, 13, 4.5) + circle(92, 27, 4.5)],
    cut: circle(50, 64, 5) + circle(30, 66, 3.4) + circle(70, 66, 3.4) + lens(16, 86, 50, 84, 84, 86, 1.2)
  }],
  // The Water of Life.
  ladyjessica: ['good', 25, {
    ink: ['M50 4C57 22 68 31 68 44 68 54 60 62 50 62 40 62 32 54 32 44 32 31 43 22 50 4Z', 'M10 66H90C88 84 72 92 50 92 28 92 12 84 10 66Z', 'M38 90H62V97H38Z'],
    cut: lens(40, 40, 39, 50, 46, 56, 1.8) + lens(18, 72, 50, 77, 82, 72, 1.5) + lens(30, 82, 50, 86, 70, 82, 1.1)
  }],
  // The Beast's fist.
  beastrabban: ['evil', 26, {
    ink: [circle(64, 34, 19), around(10, (a) => 'M' + polar(64, 34, 17, a - 0.2) + 'L' + polar(64, 34, 31, a) + 'L' + polar(64, 34, 17, a + 0.2) + 'Z'),
      'M49 44 56 51 16 96 7 87Z'],
    cut: lens(54, 30, 56, 22, 64, 20, 1.8) + lens(37, 57, 42, 61, 46, 66, 1.5) + lens(21, 75, 26, 79, 30, 84, 1.5) + lens(15, 82, 19, 86, 23, 91, 1.5)
  }],
  // The Baron, risen on his suspensors.
  baronharkonnen: ['evil', 21, {
    ink: [circle(50, 13, 9.5), 'M36 26C43 20 57 20 64 26 71 42 68 64 59 80 56 87 53 93 50 99 47 93 44 87 41 80 32 64 29 42 36 26Z',
      'M36 27C22 32 16 46 18 58 22 54 26 54 30 58ZM64 27C78 32 84 46 82 58 78 54 74 54 70 58Z',
      circle(14, 76, 2.6) + circle(86, 76, 2.6) + circle(26, 90, 2) + circle(74, 90, 2)],
    cut: lens(50, 28, 48, 60, 50, 94, 1.5) + lens(41, 30, 36, 52, 45, 82, 1.5) + lens(59, 30, 64, 52, 55, 82, 1.5) + lens(40, 24, 50, 28, 60, 24, 1.2) +
      lens(44, 11, 47, 12, 49, 14, 1) + lens(56, 11, 53, 12, 51, 14, 1)
  }],
  // Green on Arrakis.
  lietkynes: ['good', 28, {
    ink: ['M2 84C22 68 40 62 56 68 70 74 84 72 98 64V96H2Z', lens(50, 70, 47, 52, 50, 30, 2),
      'M50 48C36 46 26 36 24 22 38 24 49 34 50 48Z', 'M50 38C62 36 72 26 74 10 60 12 51 24 50 38Z',
      'M84 30C87 37 91 40 91 45 91 49 88 52 84 52 80 52 77 49 77 45 77 40 81 37 84 30Z'],
    cut: lens(29, 26, 38, 34, 48, 45, 1) + lens(70, 15, 60, 24, 52, 35, 1) + lens(12, 86, 36, 72, 58, 78, 1.4) + lens(50, 90, 72, 82, 92, 78, 1.2)
  }],
  // A lady's fan, and what it hides.
  margotfenring: ['good', 30, {
    ink: 'M50 86L' + polar(50, 86, 47, Math.PI * 1.1) + 'A47 47 0 0 1 ' + polar(50, 86, 47, Math.PI * 1.9) + 'Z',
    cut: around(7, (_, i) => { const t = Math.PI * (1.1 + (0.8 * (i + 0.5)) / 7); const [x, y] = polar(50, 86, 44, t).split(' ').map(Number); return lens(50, 82, (50 + x) / 2, (82 + y) / 2, x, y, 1.1) }) +
      'M' + polar(50, 86, 31, Math.PI * 1.12) + 'A31 31 0 0 1 ' + polar(50, 86, 31, Math.PI * 1.88) + 'L' + polar(50, 86, 28.5, Math.PI * 1.88) + 'A28.5 28.5 0 0 0 ' + polar(50, 86, 28.5, Math.PI * 1.12) + 'Z',
    inkTop: circle(50, 86, 5) + lens(50, 90, 56, 96, 66, 95, 1.3)
  }],
  // The black sun of Giedi Prime, and the na-Baron's blades.
  feydrautha: ['evil', 24, {
    ink: [ring(50, 34, 28, 21), circle(50, 34, 15), lens(10, 58, 46, 74, 90, 98, 5), lens(90, 58, 54, 74, 10, 98, 5)],
    cut: lens(20, 62, 25, 66, 26, 72, 1.6) + lens(80, 62, 75, 66, 74, 72, 1.6)
  }]
}

// Redrawn since: these icons now come from options/build.mjs.
const REDRAWN = ['ladyjessica', 'chani', 'shadoutmapes', 'muaddib', 'ghola', 'wormrider', 'margotfenring', 'scytale', 'piterdevries', 'feydrautha', 'smuggler', 'beastrabban', 'kwisatzhaderach', 'thufirhawat', 'shaihulud', 'truthsayer', 'lietkynes', 'heraldofthechange', 'shaddamiv', 'reverendmother', 'martyr', 'spiceaddict', 'dryueh', 'guildnavigator', 'baronharkonnen']
for (const [id, [side, seed, parts]] of Object.entries(ICONS)) if (!REDRAWN.includes(id)) writeFileSync(join(here, `${id}.svg`), svg(side, seed, parts))
console.log('wrote', Object.keys(ICONS).length - REDRAWN.length)
