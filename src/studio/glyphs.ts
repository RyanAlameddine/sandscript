export interface Glyph {
  id: string
  label: string
  /** Search words. */
  tags: string[]
  /** Inner SVG for a 100x100 viewBox. Uses currentColor only. */
  body: string
}

/*
 * Drawn like a woodcut: a bold silhouette with tapered lines carved out of it.
 * The black and white below only ever appear inside masks, so a glyph shows nothing but currentColor.
 */
const r2 = (n: number): number => Math.round(n * 100) / 100
const p = (d: string): string => `<path d="${d}"/>`
/** A tapered stroke from a to b, bending through c, `w` thick in the middle. */
const lens = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w = 3): string => {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const nx = (-(y2 - y1) / len) * w
  const ny = ((x2 - x1) / len) * w
  return `M${x1} ${y1}Q${r2(cx + nx)} ${r2(cy + ny)} ${x2} ${y2}Q${r2(cx - nx)} ${r2(cy - ny)} ${x1} ${y1}Z`
}
const line = (d: string, w: number, extra = ''): string => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`
/** Carves `marks` (path data, filled) and `more` (any elements) out of `shape`. */
const carve = (id: string, shape: string, marks: string, more = ''): string =>
  `<mask id="cut-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><path d="M0 0h100v100H0z" fill="#fff"/><g fill="#000">${marks ? p(marks) : ''}${more}</g></mask><g mask="url(#cut-${id})">${shape}</g>`
const cutLine = (d: string, w: number): string => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const around = (n: number, body: string, cx = 50, cy = 50, turn = 0): string =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${r2((360 / n) * i + turn)} ${cx} ${cy})">${body}</g>`).join('')
const mirror = (body: string): string => `${body}<g transform="translate(100 0) scale(-1 1)">${body}</g>`

const g = (id: string, label: string, tags: string, body: string): Glyph => ({ id, label, tags: tags.split(' '), body })

export const GLYPHS: Glyph[] = [
  g('maw', 'Worm maw', 'sandworm worm mouth teeth monster demon desert', carve('maw',
    p('M50 5C74 5 91 17 91 35 91 48 82 56 79 66 77 75 78 84 80 92H20C22 84 23 75 21 66 18 56 9 48 9 35 9 17 26 5 50 5Z'),
    Array.from({ length: 16 }, (_, i) => {
      const at = (deg: number, k: number): string => `${r2(50 + 33 * k * Math.cos((deg * Math.PI) / 180))} ${r2(34 + 21 * k * Math.sin((deg * Math.PI) / 180))}`
      const d = i * 22.5 + 8
      return `M${at(d - 8.5, 1)}L${at(d, i % 2 ? 0.62 : 0.42)}L${at(d + 8.5, 1)}Z`
    }).join('') + lens(17, 57, 50, 73, 83, 57, 2) + lens(21, 68, 50, 83, 79, 68, 2) + lens(21, 79, 50, 93, 79, 79, 1.8), '<path d="M50 9.5C70 9.5 87 20 87 35 87 49 70 59.5 50 59.5 30 59.5 13 49 13 35 13 20 30 9.5 50 9.5Z" fill="none" stroke="#000" stroke-width="1.8"/>') + p('M3 94C16 84 30 90 46 88 64 86 80 86 97 94 70 98 30 98 3 94Z')),
  g('worm', 'Sandworm', 'worm shai desert monster beast burrow', carve('worm',
    p('M12 82C12 44 22 14 50 11 74 9 91 24 92 44L86 56 81 45 76 58 70 46 64 57 60 45C60 38 56 34 50 35 40 37 38 58 38 82Z'),
    lens(14, 66, 26, 60, 39, 64, 2.4) + lens(16, 50, 28, 46, 41, 52, 2.4) + lens(21, 34, 33, 34, 44, 42, 2.4) + lens(31, 20, 42, 24, 50, 36, 2.4) + lens(47, 11, 56, 20, 58, 37, 2.4) + lens(64, 11, 69, 22, 66, 38, 2) + lens(65, 42, 76, 36, 88, 41, 2.6)) +
    p('M3 90C10 80 18 78 26 82 34 86 40 77 48 80 56 83 60 88 70 86 80 84 88 86 97 91 70 95 30 95 3 90Z')),
  g('dunes', 'Dunes', 'desert sand hills landscape', carve('dunes',
    p('M3 66C22 60 30 36 47 33 52 45 48 53 58 60 68 66 84 68 97 70L97 74C70 79 25 77 3 70Z') + p('M14 88C38 85 50 68 66 65 70 74 76 80 95 88 70 93 35 93 14 88Z'),
    lens(47, 34, 36, 50, 40, 74, 2.6) + lens(41, 40, 26, 58, 22, 72, 1.8) + lens(66, 66, 56, 78, 60, 91, 2.6) + lens(57, 71, 45, 82, 42, 90, 1.6)) + '<circle cx="74" cy="25" r="13"/>'),
  g('knives', 'Crossed knives', 'crysknife dagger blade duel fight assassin weapon', (() => {
    const blade = 'M91 5C94 32 77 52 49 68L39 57C61 44 76 28 91 5Z'
    const hilt = 'M27 53 32 49 55 74 50 79ZM37 69 42 74 21 93C17 96 12 95 9 92 6 88 7 84 10 81Z'
    const marks = lens(86, 17, 73, 42, 50, 61, 2.4) + lens(28, 73, 31, 77, 35, 79, 1.5) + lens(19, 80, 22, 84, 26, 86, 1.5)
    const back = carve('knives1', `<g transform="translate(100 0) scale(-1 1)">${carve('knives2', p(blade + hilt), marks)}</g>`, '', `<path d="${blade}${hilt}" stroke="#000" stroke-width="5"/>`)
    return back + carve('knives', p(blade + hilt), marks)
  })()),
  g('dagger', 'Dagger', 'knife blade kill assassin weapon minion', carve('dagger',
    p('M50 97C44 84 41 68 41 42H59C59 68 56 84 50 97Z') + p('M22 34C30 39 38 36 50 36 62 36 70 39 78 34 80 42 72 46 64 44H36C28 46 20 42 22 34Z') + p('M45 37 44 16H56L55 37Z') + '<circle cx="50" cy="11" r="8"/>',
    lens(50, 48, 50, 66, 50, 88, 1.8) + lens(43, 21, 50, 23, 57, 20, 1.5) + lens(43, 28, 50, 30, 57, 27, 1.5), '<circle cx="50" cy="11" r="2.6"/>')),
  g('drop', 'Water drop', 'water tears life rain oasis', carve('drop',
    p('M50 4C56 24 81 42 81 65 81 83 67 96 50 96 33 96 19 83 19 65 19 42 44 24 50 4Z'),
    lens(29, 60, 28, 82, 46, 88, 3.4) + lens(47, 24, 34, 40, 31, 52, 2) + lens(72, 62, 73, 74, 65, 82, 1.6))),
  g('moons', 'Two moons', 'night moon crescent sky', carve('moons',
    p('M58 6C31 5 9 25 9 51 9 76 29 95 54 95 69 95 80 89 88 78 60 86 37 70 36 46 35 28 43 14 58 6Z'),
    lens(20, 38, 13, 56, 25, 74, 2.2) + lens(32, 24, 22, 42, 30, 62, 1.8) + lens(33, 80, 45, 90, 62, 90, 2)) + carve('moons2', '<circle cx="73" cy="36" r="17"/>', lens(63, 32, 64, 45, 76, 48, 2.2), '<circle cx="78" cy="30" r="2.8"/>')),
  g('hood', 'Hooded figure', 'cloak stranger witch priest nun reverend robe secret', carve('hood',
    p('M52 4C70 8 77 25 76 42 85 53 91 72 93 96H7C9 72 15 53 24 42 23 25 32 6 52 4Z'),
    'M41 42C44 40 48 42 48.5 45 45.5 46 42 45 41 42Z' + 'M59 42C56 40 52 42 51.5 45 54.5 46 58 45 59 42Z' + lens(50, 78, 48, 86, 50, 96, 1.8) + lens(30, 58, 22, 76, 23, 96, 2.2) + lens(70, 58, 78, 76, 77, 96, 2.2) + lens(39, 74, 35, 84, 36, 96, 1.5) + lens(61, 74, 65, 84, 64, 96, 1.5),
    cutLine('M50 17C64 22 69 34 66 48 63 60 57 67 50 71 43 67 37 60 34 48 31 34 36 22 50 17Z', 2.8))),
  g('eye', 'Eye', 'see watch vision seer oracle prescience', carve('eye',
    p('M3 53C17 30 33 21 50 21 67 21 83 30 97 53 83 73 67 81 50 81 33 81 17 73 3 53Z'),
    'M13 53C24 36 37 30 50 30 63 30 76 36 87 53 76 67 63 73 50 73 37 73 24 67 13 53Z') +
    carve('eye2', '<circle cx="50" cy="51" r="19"/>', '', `<circle cx="56" cy="44" r="4.5"/>${around(12, p(lens(50, 34, 50, 37, 50, 41, 1)), 50, 51, 15)}`) +
    p(lens(18, 24, 22, 28, 27, 31, 2.4) + lens(34, 11, 36, 15, 39, 21, 2.4) + lens(50, 6, 50, 12, 50, 18, 2.6) + lens(66, 11, 64, 15, 61, 21, 2.4) + lens(82, 24, 78, 28, 73, 31, 2.4))),
  g('hourglass', 'Hourglass', 'time sand patience clock', carve('hourglass',
    p('M20 5H80L83 15H17Z') + p('M17 85H83L80 95H20Z') + p('M25 15H75C75 34 65 43 56 50 65 57 75 66 75 85H25C25 66 35 57 44 50 35 43 25 34 25 15Z'),
    'M31 18H69C68 25 66 29 63 33H37C34 29 32 25 31 18Z' + 'M50 54C58 60 64 66 67 74 60 72 54 67 51 61V56ZM50 54C42 60 36 66 33 74 40 72 46 67 49 61Z' + lens(22, 10, 50, 11, 78, 10, 1.2) + lens(22, 90, 50, 91, 78, 90, 1.2))),
  g('crown', 'Crown', 'king queen emperor royal noble ruler court', carve('crown',
    p('M12 78 5 31C15 38 22 45 29 52 34 40 42 26 50 12 58 26 66 40 71 52 78 45 85 38 95 31L88 78Z') + p('M13 81H87V92H13Z') + '<circle cx="50" cy="10" r="6"/><circle cx="6" cy="29" r="5"/><circle cx="94" cy="29" r="5"/>',
    'M50 52 57 62 50 72 43 62Z' + lens(18, 73, 50, 80, 82, 73, 1.4) + lens(16, 45, 18, 58, 21, 68, 1.6) + lens(84, 45, 82, 58, 79, 68, 1.6), '<circle cx="29" cy="65" r="3.4"/><circle cx="71" cy="65" r="3.4"/>')),
  g('vial', 'Poison vial', 'poison bottle potion venom alchemy poisoner', carve('vial',
    p('M41 3H59V13H41Z') + p('M36 14H64V22H60V36C75 42 85 53 85 68 85 85 70 96 50 96 30 96 15 85 15 68 15 53 25 42 40 36V22H36Z'),
    lens(24, 60, 22, 76, 36, 87, 2.8) + lens(46, 24, 46, 32, 45, 39, 1.4) + lens(26, 56, 50, 52, 74, 56, 1.4),
    '<path d="M50 59C60 59 66 65 66 72 66 77 63 79 60 80V86H40V80C37 79 34 77 34 72 34 65 40 59 50 59Z"/>') +
    '<circle cx="43.5" cy="72" r="4"/><circle cx="56.5" cy="72" r="4"/>' + p('M46.5 80h2v6h-2zM51.5 80h2v6h-2z')),
  g('flyer', 'Dragonfly flyer', 'ornithopter thopter aircraft wings dragonfly insect pilot', `<g transform="rotate(38 50 50) translate(12 10) scale(.8)">${mirror(carve('flyer', p('M46 37C30 20 14 12-6 12-2 26 20 40 46 43Z') + p('M46 45C28 44 10 52-2 68 16 72 34 62 47 52Z'), lens(0, 15, 24, 24, 45, 39, 1.7) + lens(5, 65, 24, 54, 45, 48, 1.6)))}${carve('flyer2',
    p('M50 5C62 8 64 26 59 42L54 78 66 95 50 89 34 95 46 78 41 42C36 26 38 8 50 5Z'), 'M48.5 12V26L42 23C42 17 44 13 48.5 12ZM51.5 12V26L58 23C58 17 56 13 51.5 12Z' + lens(43, 46, 50, 49, 57, 46, 1.5) + lens(44, 56, 50, 59, 56, 56, 1.5) + lens(45, 66, 50, 69, 55, 66, 1.5))}</g>`),
  g('ring', 'Signet ring', 'jewel noble house seal heir duke', carve('ring',
    '<path d="M50 34a30.5 30.5 0 1 0 .1 0ZM50 45a20 20 0 1 1-.1 0Z" fill-rule="evenodd"/>' + p('M28 24 38 6H62L72 24 62 44H38Z'),
    lens(24, 56, 20, 72, 34, 86, 2) + 'M50 12 61 24 50 38 39 24Z') + p('M50 17 56 24 50 32 44 24Z')),
  g('tent', 'Tent', 'camp shelter desert nomad stilltent', carve('tent',
    p('M50 12C58 38 76 62 97 84L90 90H10L3 84C24 62 42 38 50 12Z') + p('M48 3H52V16H48Z') + p('M52 4 68 8 52 13Z'),
    'M50 40C54 58 60 76 68 90H36C44 74 48 58 50 40Z' + lens(44, 34, 32, 62, 14, 84, 1.6) + lens(56, 34, 68, 62, 86, 84, 1.6)) + p('M50 46C52 62 50 78 44 90H40C46 76 49 62 50 46Z')),
  g('flower', 'Spice flower', 'spice melange bloom plant garden rose', carve('flower',
    around(8, p('M50 45C39 35 38 18 50 4 62 18 61 35 50 45Z')) + '<circle cx="50" cy="50" r="14"/>',
    '', around(8, p(lens(50, 14, 50, 25, 50, 34, 1.5))) + '<path d="M50 37a13 13 0 1 0 .1 0Zm0 3a10 10 0 1 1-.1 0Z" fill-rule="evenodd"/>') ),
  g('scorpion', 'Scorpion', 'sting venom insect desert poison', (() => {
    const half = line('M42 52C34 48 27 48 20 54', 3.6) + line('M42 59C33 58 26 60 19 68', 3.6) + line('M43 66C36 67 30 71 25 80', 3.6) + line('M43 44C36 42 29 41 24 34', 4.5) +
      p('M28 38C16 38 8 28 12 11 16 16 18 20 20 25 21 19 24 15 30 12 36 22 36 33 28 38Z')
    return mirror(half) + carve('scorpion', p('M50 36C59 36 63 44 62 54 61 64 57 72 50 74 43 72 39 64 38 54 37 44 41 36 50 36Z'), lens(39, 50, 50, 54, 61, 50, 1.4) + lens(39, 58, 50, 62, 61, 58, 1.4) + lens(42, 66, 50, 69, 58, 66, 1.3), '<circle cx="46.5" cy="43" r="1.8"/><circle cx="53.5" cy="43" r="1.8"/>') +
      line('M50 73C50 84 57 92 67 91 78 90 83 80 78 72', 7, ' stroke-dasharray="5 7.5"') + p('M84 75C78 75 73 71 72 66 73 61 70 57 65 55 75 53 85 59 86 68 86 71 86 73 84 75Z')
  })()),
  g('mouse', 'Desert mouse', 'jerboa muaddib kangaroo rat small animal', carve('mouse',
    p('M30 40C22 26 22 10 30 4 39 9 42 22 41 34 47 24 56 16 65 17 66 28 58 38 49 43 57 47 62 53 69 57 80 63 82 78 72 87L80 92H44L52 86C46 86 40 82 38 76L31 83 27 80 33 68C31 65 31 62 32 59 24 60 15 58 10 53 14 46 21 41 30 40Z'),
    lens(31, 12, 30, 24, 35, 36, 2) + lens(60, 22, 53, 28, 47, 38, 1.8) + lens(55, 64, 48, 74, 57, 85, 2) + lens(38, 60, 44, 64, 46, 70, 1.5), '<circle cx="28" cy="48" r="2.6"/>') +
    line('M75 84C92 84 95 66 86 54 80 45 82 36 88 30', 3.4) + p('M84 34C82 24 86 14 95 9 98 20 95 30 88 36Z')),
  g('coffin', 'Coffin', 'death grave undertaker funeral dead', carve('coffin',
    p('M36 3H64L82 29 68 97H32L18 29Z'), '',
    cutLine('M38.5 10H61.500L74 30 62.5 90H37.500L26 30Z', 2.4) + '<path d="M46.5 26h7v12h11v7h-11v30h-7V45h-11v-7h11z"/>')),
  g('mask', 'Court mask', 'theatre actor disguise deceive face dancer masquerade', carve('mask',
    p('M8 16C24 22 38 20 50 15 62 20 76 22 92 16 95 48 80 82 50 96 20 82 5 48 8 16Z'),
    'M19 42C27 33 38 35 43 45 35 51 26 50 19 42Z' + 'M81 42C73 33 62 35 57 45 65 51 74 50 81 42Z' + 'M32 67C42 71 58 71 68 67 62 80 55 83 50 83 45 83 38 80 32 67Z' + lens(17, 30, 28, 24, 42, 32, 1.6) + lens(83, 30, 72, 24, 58, 32, 1.6) + lens(50, 46, 47, 56, 50, 62, 1.5) )),
  g('candle', 'Candle', 'light flame night vigil', carve('candle',
    p('M50 2C60 15 62 23 58 31 56 35 53 37 50 37 47 37 44 35 42 31 38 23 45 16 50 2Z') + p('M36 43C42 40 58 40 64 43V80H36Z') + p('M14 78C32 83 68 83 86 78 86 90 72 96 50 96 28 96 14 90 14 78Z') + line('M83 82C95 78 96 92 84 91', 4),
    lens(50, 17, 46, 26, 50, 33, 2.4) + 'M36 50C39 50 40 52 40 57 40 61 43 61 43 57 43 51 46 49 52 49 45 46 40 46 36 47Z' + lens(57, 50, 58, 62, 56, 74, 1.5) + lens(24, 86, 48, 92, 74, 87, 1.5)) + p('M49 36h2v7h-2z')),
  g('scroll', 'Scroll', 'letter law decree message prophecy text', carve('scroll',
    p('M26 7H84C98 7 98 28 84 28H78V72H28V28H26C12 28 12 7 26 7Z') + p('M16 72H74C88 72 88 93 74 93H16C2 93 2 72 16 72Z'),
    lens(26, 28, 52, 30, 80, 28, 1.6) + lens(18, 72, 46, 70, 76, 72, 1.6) + lens(36, 39, 52, 37, 70, 39, 2) + lens(36, 48, 52, 50, 66, 48, 2) + lens(36, 57, 46, 55, 58, 57, 2) + lens(32, 14, 52, 13, 76, 14, 1.3) + lens(26, 86, 46, 87, 66, 86, 1.3), cutLine('M85 12C91 13 91 22 85 22 81 22 81 17 84 17M15 77C9 78 9 87 15 87 19 87 19 82 16 82', 2))),
  g('chalice', 'Chalice', 'cup wine poison feast blood grail drink', carve('chalice',
    p('M18 7H82C84 36 72 54 55 58 54 68 56 77 63 81 72 83 77 88 77 95H23C23 88 28 83 37 81 44 77 46 68 45 58 28 54 16 36 18 7Z'),
    lens(20, 18, 50, 25, 80, 18, 2) + lens(26, 28, 28, 42, 40, 50, 2.2) + lens(44, 66, 50, 69, 56, 66, 1.5) + lens(32, 89, 50, 86, 68, 89, 1.3), '<path d="m50 29 6 8-6 9-6-9z"/>')),
  g('lantern', 'Lantern', 'light lamp night watch guide', carve('lantern',
    p('M36 22 42 14H58L64 22 74 30V35H26V30Z') + p('M29 38H71L74 82H26Z') + p('M21 84H79V94H21Z') + line('M38 18C30 0 70 0 62 18', 4),
    'M35 43H65L67 78H33Z') + p('M50 45C58 55 61 60 59 68 57 74 54 76 50 76 46 76 43 74 41 68 39 60 47 56 50 45Z')),
  g('bell', 'Bell', 'toll alarm church warning sound', carve('bell',
    p('M50 9C71 11 75 28 76 46 77 60 82 68 91 76H9C18 68 23 60 24 46 25 28 29 11 50 9Z') + p('M9 78H91V85H9Z') + '<circle cx="50" cy="9" r="6"/><path d="M40 86H60C60 99 40 99 40 86Z"/>',
    lens(35, 24, 30, 44, 27, 64, 2.8) + lens(43, 21, 40, 38, 39, 60, 1.5) + lens(20, 71, 50, 74, 80, 71, 1.3))),
  g('key', 'Key', 'secret lock open gate jailer', carve('key',
    p('M50 3C66 3 76 14 76 27 76 40 67 49 56 51V97H44V51C33 49 24 40 24 27 24 14 34 3 50 3Z') + p('M56 70H76V79H70V84H76V93H56Z') + p('M40 53H60V60H40Z'),
    lens(48, 64, 47, 78, 48, 92, 1.2), '<path d="M50 13C60 13 66 19 66 27 66 35 59 41 50 41 41 41 34 35 34 27 34 19 40 13 50 13Z"/>') + around(4, p('M50 26C46 22 46 18 50 15 54 18 54 22 50 26Z'), 50, 27)),
  g('spider', 'Spider', 'web weaver venom scheme insect', mirror(line('M44 42C34 36 28 24 30 8', 3.6) + line('M42 46C28 44 18 36 10 22', 3.6) + line('M42 52C28 54 16 58 7 72', 3.6) + line('M44 57C34 64 28 76 29 94', 3.6)) +
    carve('spider', p('M50 50C64 51 69 62 67 73 65 84 58 91 50 92 42 91 35 84 33 73 31 62 36 51 50 50Z') + p('M50 33C58 33 62 39 61 45 60 50 55 53 50 53 45 53 40 50 39 45 38 39 42 33 50 33Z') + p('M44 34 42 25 48 32ZM56 34 58 25 52 32Z'),
      'M50 60 57 66 52 72 57 80H43L48 72 43 66Z' + lens(40, 50, 50, 55, 60, 50, 1.2), '<circle cx="46" cy="41" r="1.8"/><circle cx="54" cy="41" r="1.8"/>')),
  g('hand', 'Open hand', 'palm fate touch stop oath fortune', carve('hand',
    p('M33 95C31 84 21 72 13 58 8 50 16 44 22 50L31 61 27 23C26 14 36 13 38 22L43 47 44 11C44 2 55 2 55 11L57 46 62 17C64 9 73 10 72 19L69 50 78 32C82 24 90 29 87 37 82 53 80 68 72 80 69 86 69 90 69 95Z'),
    'M35 68C42 60 58 60 65 68 58 76 42 76 35 68Z' + lens(32, 30, 34, 38, 36, 46, 1.2) + lens(49.5, 16, 49, 30, 50, 44, 1.2) + lens(67, 24, 65, 36, 63, 46, 1.2) + lens(36, 88, 50, 85, 66, 88, 1.4)) + '<circle cx="50" cy="68" r="4.5"/>'),
  g('serpent', 'Serpent', 'snake viper coil venom temptation', carve('serpent',
    line('M64 25C80 34 76 48 56 50 32 52 20 60 25 72 31 86 66 86 78 74', 13) + p('M73 80C82 78 89 71 93 58 84 60 76 64 72 70Z') + p('M70 33C58 36 42 33 30 22 28 14 36 8 48 7 62 5 74 12 76 24Z'),
    lens(31, 22, 44, 25, 56, 22, 1.7) + lens(66, 36, 72, 38, 78, 34, 1.5) + lens(64, 43, 68, 48, 70, 54, 1.5) + lens(52, 44, 53, 50, 52, 57, 1.5) + lens(38, 47, 40, 53, 42, 59, 1.5) + lens(24, 55, 29, 59, 34, 63, 1.5) + lens(19, 70, 26, 71, 33, 70, 1.5) + lens(29, 85, 33, 80, 36, 75, 1.5) + lens(48, 90, 49, 83, 48, 77, 1.5) + lens(68, 86, 65, 80, 62, 75, 1.5), '<path d="M46 15C50 11 55 12 57 16 53 18 49 18 46 15Z"/>') +
    line('M31 25C24 27 19 26 14 31M20 27C17 25 14 24 10 24', 2.2)),
  g('sun', 'Sun', 'day heat noon light desert', carve('sun', '<circle cx="50" cy="50" r="21"/>', lens(38, 44, 34, 60, 50, 65, 2.2)) +
    around(8, p('M43 24C45 16 49 12 50 3 51 12 55 16 57 24 53 22 47 22 43 24Z')) + around(8, p('M47 23C46 18 53 15 49 9 57 13 53 18 53 23 51 22 49 22 47 23Z'), 50, 50, 22.5)),
  g('storm', 'Sandstorm', 'wind tornado whirlwind coriolis weather', p(lens(4, 10, 50, 28, 96, 8, 12) + lens(14, 30, 56, 44, 90, 25, 11) + lens(24, 47, 60, 59, 82, 41, 10) + lens(30, 62, 54, 73, 74, 56, 9) + lens(37, 76, 54, 85, 67, 70, 7)) +
    '<circle cx="11" cy="47" r="3.4"/><circle cx="19" cy="68" r="2.8"/><circle cx="86" cy="62" r="3.2"/><circle cx="78" cy="79" r="2.6"/>' + p('M8 94C28 84 40 90 52 86 66 84 78 88 92 94 66 98 30 98 8 94Z')),
  g('tooth', 'Tooth', 'fang bite poison doctor traitor', carve('tooth',
    p('M50 17C60 8 82 5 86 25 89 42 79 50 76 66 74 80 72 95 66 96 58 96 60 66 50 64 40 66 42 96 34 96 28 95 26 80 24 66 21 50 11 42 14 25 18 5 40 8 50 17Z'),
    lens(24, 24, 20, 38, 29, 50, 3) + lens(38, 22, 50, 30, 62, 21, 1.8) + lens(71, 52, 68, 68, 67, 84, 1.6) + lens(30, 60, 32, 72, 33, 84, 1.6))),
  g('harvester', 'Harvester', 'crawler machine spice factory mining industry', carve('harvester',
    p('M14 40H34L40 26H66V40H80L96 58 92 66H12L8 52Z') + p('M46 10H52V28H46ZM57 5H63V28H57Z') + p('M16 68H86C98 68 98 91 86 91H16C4 91 4 68 16 68Z'),
    'M45 31H61V38H45Z' + lens(14, 53, 44, 50, 78, 53, 1.5) + lens(80, 44, 82, 54, 91, 59, 1.5), [18, 34.5, 51, 67.5, 84].map((x) => `<circle cx="${x}" cy="79.5" r="6"/>`).join('')) +
    [18, 34.5, 51, 67.5, 84].map((x) => `<circle cx="${x}" cy="79.5" r="2.8"/>`).join('') + p(lens(49, 7, 40, 2, 32, 5, 2) + lens(60, 3, 72, 0, 82, 6, 2))),
  g('thumper', 'Thumper', 'stake rhythm call worm drum beat', carve('thumper',
    p('M36 5H64V17H36Z') + p('M44 17H56V32H44Z') + p('M38 32H62V60H38Z') + p('M43 60H57L50 88Z'),
    lens(40, 41, 50, 43, 60, 41, 1.3) + lens(40, 50, 50, 52, 60, 50, 1.3) + lens(40, 11, 50, 12, 60, 11, 1.2)) +
    mirror(p(lens(32, 66, 21, 74, 30, 83, 2.6) + lens(23, 58, 6, 74, 21, 90, 3))) + p('M12 95C30 86 70 86 88 95 66 99 34 99 12 95Z')),
  g('skull', 'Skull', 'death dead kill bone demon', carve('skull',
    p('M50 5C76 5 90 22 89 44 88 56 83 64 74 69L73 82C70 90 62 95 50 95 38 95 30 90 27 82L26 69C17 64 12 56 11 44 10 22 24 5 50 5Z'),
    'M22 46C24 36 38 36 44 46 43 58 30 62 24 57 21 54 21 50 22 46Z' + 'M78 46C76 36 62 36 56 46 57 58 70 62 76 57 79 54 79 50 78 46Z' + 'M50 55 56 68C53 70 52 66 50 66 48 66 47 70 44 68Z' + lens(40, 78, 40, 86, 41, 95, 1.5) + lens(50, 78, 50, 86, 50, 96, 1.5) + lens(60, 78, 60, 86, 59, 95, 1.5) + lens(24, 26, 30, 14, 44, 11, 2))),
  g('hawk', 'Hawk', 'bird raven falcon eagle hunt messenger', carve('hawk',
    p('M4 34C8 24 18 19 28 21 42 8 66 14 76 32 86 50 88 72 95 95 82 91 74 92 64 96 50 92 38 82 34 66 31 56 34 50 30 45 24 40 18 40 14 48 6 46 3 40 4 34Z'),
    lens(10, 33, 18, 28, 28, 34, 1.5) + lens(52, 24, 68, 38, 74, 62, 2.2) + lens(46, 36, 60, 50, 66, 78, 2.2) + lens(42, 50, 48, 66, 58, 84, 2) + lens(76, 60, 82, 74, 86, 88, 1.8) + lens(70, 74, 74, 82, 77, 90, 1.5), '<circle cx="38" cy="29" r="3.6"/>') + '<circle cx="38" cy="29" r="1.5"/>'),
  g('throne', 'Throne', 'king emperor court seat power chair', carve('throne',
    p('M28 58V26L20 18 28 12 34 18 50 3 66 18 72 12 80 18 72 26V58Z') + p('M12 46H26V60H74V46H88V54L84 58V74H88V96H76V82H24V96H12V74H16V58L12 54Z'),
    'M50 16 63 28V54H37V28Z' + lens(18, 67, 50, 70, 82, 67, 1.8) + lens(20, 76, 50, 74, 80, 76, 1.3)) + p('M50 23 58 36 50 49 42 36Z')),
  g('scales', 'Scales', 'judge law justice balance trial merchant', p('M47 10H53V82H47Z') + '<circle cx="50" cy="9" r="6"/>' + p('M11 24C24 16 36 24 50 18 64 24 76 16 89 24 76 24 64 32 50 26 36 32 24 24 11 24Z') + p('M28 95C30 86 40 84 46 78H54C60 84 70 86 72 95Z') +
    mirror(line('M17 24 6 59M17 24 28 59', 2) + p('M2 59H33C32 70 25 74 17 74 9 74 3 70 2 59Z'))),
  g('heart', 'Heart', 'love lover blood life sweetheart', carve('heart',
    p('M50 95C30 78 6 60 6 35 6 18 17 8 30 8 40 8 47 14 50 22 53 14 60 8 70 8 83 8 94 18 94 35 94 60 70 78 50 95Z'),
    lens(20, 24, 12, 42, 30, 60, 3.4) + lens(80, 26, 84, 40, 76, 52, 1.8) + lens(74, 56, 66, 66, 57, 74, 1.5))),
  g('chains', 'Broken chain', 'prison slave captive bound shackle freedom', (() => {
    const link = '<rect x="-9" y="-16" width="18" height="32" rx="9" fill="none" stroke="currentColor" stroke-width="6.5"/>'
    const at = (x: number, y: number, a: number): string => `<g transform="translate(${x} ${y}) rotate(${a})">${link}</g>`
    return at(20, 20, -45) + p('M27 24 32 19 47 34 42 39Z') + `<g transform="rotate(180 50 50)">${at(20, 20, -45)}${p('M27 24 32 19 47 34 42 39Z')}</g>` + p(lens(58, 40, 64, 32, 72, 22, 2.6) + lens(66, 46, 76, 42, 88, 40, 2.4) + lens(52, 32, 54, 22, 58, 11, 2.4) + lens(42, 60, 36, 68, 28, 78, 2.6) + lens(34, 54, 24, 58, 12, 60, 2.4) + lens(48, 68, 46, 78, 42, 89, 2.4))
  })()),
  g('fire', 'Fire', 'flame burn brazier heat torch', carve('fire',
    p('M54 3C58 22 82 36 82 62 82 82 68 96 50 96 32 96 18 83 18 64 18 50 26 42 31 31 36 37 38 41 40 46 48 34 54 20 54 3Z'),
    'M51 52C54 62 64 67 64 78 64 87 58 92 50 92 42 92 36 87 36 78 36 72 40 68 42 63 44 65 45 67 46 69 50 64 52 59 51 52Z' + lens(28, 52, 21, 66, 31, 80, 2) + lens(58, 26, 74, 44, 73, 62, 2))),
  g('tower', 'Fortress', 'castle keep city gate wall home', carve('tower',
    p('M34 6H42V13H46V6H54V13H58V6H66V32H34Z') + p('M8 42H15V49H20V42H27V49H34V32H66V49H73V42H80V49H85V42H92V94H8Z'),
    'M41 94V78C41 66 59 66 59 78V94Z' + 'M47 28V21C47 17 53 17 53 21V28Z' + lens(34, 38, 50, 40, 66, 38, 1.3) + lens(10, 56, 50, 59, 90, 56, 1.5) + 'M20 66H25V78H20ZM75 66H80V78H75Z') ),
  g('needle', 'Needle', 'test pain thread poison gom jabbar prick', carve('needle',
    p('M93 7C97 11 95 17 90 22L18 86 6 94 14 82 78 10C83 5 89 3 93 7Z'), lens(90, 10, 84, 16, 76, 25, 2.6)) +
    line('M85 15C70 2 48 10 52 24 56 38 82 36 82 52 82 66 62 64 60 76 59 86 70 92 82 88', 3) + p('M22 40C25 50 32 53 32 61 32 67 28 71 22 71 16 71 12 67 12 61 12 53 19 50 22 40Z')),
  g('book', 'Book', 'bible knowledge scholar lore record library', carve('book',
    p('M50 20C38 10 20 9 4 13V80C20 76 38 78 50 88 62 78 80 76 96 80V13C80 9 62 10 50 20Z'),
    lens(50, 22, 48, 54, 50, 84, 1.7) + lens(13, 26, 28, 23, 42, 31, 1.7) + lens(13, 38, 28, 35, 42, 43, 1.7) + lens(13, 50, 28, 47, 42, 55, 1.7) + lens(13, 62, 28, 59, 42, 67, 1.7) + 'M73 28 82 44 73 60 64 44Z') + '<circle cx="73" cy="44" r="4"/>' + p('M4 85C22 81 38 84 50 94 62 84 78 81 96 85V89C78 86 64 89 53 98H47C36 89 22 86 4 89Z')),
  g('oasis', 'Oasis palm', 'palm tree water garden shade desert', carve('oasis',
    p('M46 40C52 54 52 70 46 86H58C62 68 60 52 53 38Z') + p('M50 38C44 24 30 18 12 26 26 26 36 32 44 40 30 36 14 42 8 58 22 48 36 44 49 43 40 50 36 58 37 70 42 58 48 50 54 44 66 48 74 58 76 72 82 56 74 44 60 40 72 34 84 36 94 46 90 28 72 22 57 34 60 22 68 14 80 12 62 4 50 18 50 38Z'),
    lens(49, 56, 54, 58, 59, 55, 1.2) + lens(49, 66, 54, 68, 60, 65, 1.2) + lens(48, 76, 54, 78, 59, 75, 1.2)) + p('M6 90C24 82 76 82 94 90 74 98 26 98 6 90Z')),
  g('dice', 'Dice', 'gamble luck chance game fortune', carve('dice',
    p('M50 5 91 26V73L50 95 9 73V26Z'), '', cutLine('M12 28 50 48 88 28M50 48V92', 2.6) +
      '<ellipse cx="50" cy="26" rx="7" ry="4"/><ellipse cx="22" cy="45" rx="3.8" ry="5.5"/><ellipse cx="37" cy="74" rx="3.8" ry="5.5"/><ellipse cx="29.5" cy="59.5" rx="3.8" ry="5.5"/><ellipse cx="63" cy="55" rx="3.8" ry="5.5"/><ellipse cx="78" cy="68" rx="3.8" ry="5.5"/><ellipse cx="78" cy="46" rx="3.8" ry="5.5"/><ellipse cx="63" cy="77" rx="3.8" ry="5.5"/>')),
  g('fan', 'Court fan', 'lady courtesan noble gossip secret fashion', carve('fan',
    p('M50 92 3 44C14 22 32 12 50 12 68 12 86 22 97 44Z'), '', `<path d="M50 68a18 18 0 0 0-14 7L50 90l14-15a18 18 0 0 0-14-7Z" opacity="0"/>${[-36, -24, -12, 0, 12, 24, 36].map((a) => `<g transform="rotate(${a} 50 92)">${p(lens(50, 16, 50, 44, 50, 78, 1.3))}</g>`).join('')}` + cutLine('M21 62C36 46 64 46 79 62', 2.4)) + '<circle cx="50" cy="91" r="6"/>')
]

/** A glyph as a standalone file, with the margin official icons have, so that it comes out the same size beside them. */
export const glyphFile = (glyph: Glyph, color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 144 144" width="512" height="512" fill="${color}">${glyph.body.replaceAll('currentColor', color)}</svg>`
