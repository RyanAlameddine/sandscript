// Draws every option as SVG next to this file. Run: node examples/icons/options/build.mjs
import { copyFileSync, writeFileSync } from 'node:fs'
import { render } from './ink.mjs'
import { GOOD } from './draw-good.mjs'
import { EVIL } from './draw-evil.mjs'
import { GOOD2, EVIL2, kept } from './draw-round2.mjs'
// Loaded last: drawings share one random sequence for their hatching, so new files go after older ones.
import mine from './round3/draw-mine.mjs'
import baron from './round3/draw-baron.mjs'
import herald from './round3/draw-herald.mjs'
import shaddam from './round3/draw-shaddam.mjs'
import spice from './round3/draw-spice.mjs'
import mine4 from './round4/draw-mine.mjs'
import baronFace from './round4/face/draw.mjs'
import baronFilm from './round4/film/draw.mjs'
import baronSymbol from './round4/symbol/draw.mjs'
import baronMine from './round4/mine/draw.mjs'
import baronSimple from './round4/simple/draw.mjs'

let count = 0
const write = (side, name, body) => writeFileSync(new URL(`${name}.svg`, import.meta.url), render(side, ++count, body))
for (const [side, set, letters] of [['good', GOOD, 'ab'], ['evil', EVIL, 'ab'], ['good', GOOD2, 'cde'], ['evil', EVIL2, 'cde']])
  for (const [id, options] of Object.entries(set)) options.forEach((body, i) => write(side, `${id}-${letters[i]}`, body))
for (const id of ['kwisatzhaderach', 'thufirhawat', 'shaihulud', 'truthsayer', 'lietkynes']) write('good', `${id}-kept`, kept(id))
for (const { name, side, body } of [...mine, ...baron, ...herald, ...shaddam, ...spice, ...mine4, ...baronFace, ...baronFilm, ...baronSymbol, ...baronMine, ...baronSimple]) write(side, name, body)

// The options chosen for the script, copied over the first drawings in the folder above.
const CHOSEN = { ladyjessica: 'a', chani: 'b', shadoutmapes: 'a', muaddib: 'b', ghola: 'a', wormrider: 'a', margotfenring: 'b', scytale: 'a', piterdevries: 'a', feydrautha: 'a', smuggler: 'c', beastrabban: 'e', kwisatzhaderach: 'kept', thufirhawat: 'kept', shaihulud: 'kept', truthsayer: 'kept', lietkynes: 'kept', heraldofthechange: 'j', shaddamiv: 'n', baronharkonnen: 'ag', reverendmother: 'f', martyr: 'g', spiceaddict: 'f', dryueh: 'f', guildnavigator: 'f' }
for (const [id, letter] of Object.entries(CHOSEN)) copyFileSync(new URL(`${id}-${letter}.svg`, import.meta.url), new URL(`../${id}.svg`, import.meta.url))
console.log('wrote', count)
