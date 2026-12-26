/**
 * The official player, Storyteller and night sheets, made in the browser with the official Script Tool's own layouts, fonts and engine,
 * so the PDF is the same one the tool makes. Nothing is sent anywhere.
 */
import { FANCY_THEMES } from './fancy-themes'
import type { CustomCharacter, PageSize, ScriptDoc } from '@shared/types'
import { strToU8 } from 'fflate'
import { TEAM_INK, rasterize } from '../lib/art'
import { getCharacter } from '../lib/doc'
import { asset } from '../lib/platform'
import { toScriptJson } from '../lib/scriptJson'
import { GLYPHS, glyphFile } from '../studio/glyphs'
import { documentCss } from './doc-css'
import type { OfficialJob, OfficialReply } from './official.worker'

/** `all` is every sheet in one file, as the tool makes it. */
export type OfficialKind = 'player' | 'storyteller' | 'night' | 'all'
/** `classic` is exactly the tool's; the others are ours, after the printed sheets in the box. */
export type SheetLook = 'classic' | keyof typeof FANCY_THEMES
export interface OfficialPages { pdf: Uint8Array; /** The same pages, for the preview and for pictures. */ html: string }

/** The tool's options as they stand when nobody has changed them. */
export const toolOptions = (kind: OfficialKind, size: PageSize, look: SheetLook = 'classic'): object => {
  const columns = Object.fromEntries(['townsfolk', 'outsiders', 'minions', 'demons'].map((t) => [t, { balance_cols: 'infer' }]))
  const font = { size: 1, title: { name: 'OFL Sorts Mill Goudy' }, author: { name: 'OFL Sorts Mill Goudy' }, body: { name: 'Trade Gothic LT Std' }, characterName: { name: 'Trade Gothic LT Std' } }
  return {
    language: 'en', page: { size: size === 'A4' ? 'a4' : 'us-letter', export: { playerSheet: kind === 'player' || kind === 'all', stSheet: kind === 'storyteller' || kind === 'all', nightSheet: kind === 'night' || kind === 'all' }, autosize: false },
    scriptSize: 'standard', teensyLandscape: false, scaling: 1, selectedTheme: look === 'classic' ? 'std' : 'fancy-sandscript', theme: { std: { ...columns, font, semanticLineBreaks: false }, sandscript: look === 'classic' ? undefined : FANCY_THEMES[look] },
    iconScale: 1, iconDisplacement: 0, tinyNPCs: { max: 3, iconsOnly: false }, displayPlayerCountTable: true,
    stSheet: { compactNightSheet: true }, nightSheet: { includeTravellers: false }, adjust: {}
  }
}

const SUFFIX: Record<string, string> = { townsfolk: '_g', outsider: '_g', minion: '_e', demon: '_e' }
/** The layouts add the Djinn and the Bootlegger themselves. */
export const officialIcons = (doc: ScriptDoc): OfficialJob['icons'] => [...new Set([...doc.characterIds, 'djinn', 'bootlegger'])].flatMap((id): OfficialJob['icons'] => {
  const c = getCharacter(doc, id)
  if (!c || c.source !== 'official') return []
  const file = `${c.id}${SUFFIX[c.team] ?? ''}.webp`
  return [[`/icons/${c.edition}/${file}`, `icons/${file}`]]
})

/** How much of its square a homebrew picture may fill. The layouts enlarge every icon, counting on the wide empty border official ones have. */
const FILL = 0.62
/** Any picture as a square PNG, with a border added if it lacks one. */
export const fitIcon = async (source: string): Promise<string> => {
  const picture = new Image()
  picture.src = await rasterize(source, 1024)
  await picture.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.drawImage(picture, 0, 0)
  const { data } = g.getImageData(0, 0, 1024, 1024)
  let [left, top, right, bottom] = [1024, 1024, 0, 0]
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (data[(y * 1024 + x) * 4 + 3] > 40) {
    left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1)
  }
  const extent = Math.max(right - left, bottom - top) / 1024
  const scale = extent > FILL ? FILL / extent : 1
  // Shrunk pictures are centred by what is drawn, not by their file's edges.
  const [cx, cy] = scale < 1 ? [(left + right) / 2, (top + bottom) / 2] : [512, 512]
  canvas.width = canvas.height = 640
  g.imageSmoothingQuality = 'high'
  g.setTransform(scale * 0.625, 0, 0, scale * 0.625, 320 - cx * scale * 0.625, 320 - cy * scale * 0.625)
  g.drawImage(picture, 0, 0)
  return canvas.toDataURL('image/png')
}

const toBytes = async (dataUrl: string): Promise<Uint8Array> => new Uint8Array(await (await fetch(dataUrl)).arrayBuffer())
const drawn = new Map<string, Promise<Uint8Array | null>>()
/** A homebrew character's own icon, or null to use its team's. */
const picture = async ({ art, team }: CustomCharacter): Promise<Uint8Array | null> => {
  if (art.kind === 'glyph') {
    const glyph = GLYPHS.find((g) => g.id === art.glyph)
    return glyph ? strToU8(glyphFile(glyph, art.color ?? TEAM_INK[team])) : null
  }
  const source = art.kind === 'image' ? art.dataUrl : art.kind === 'url' ? art.urls[0] : undefined
  if (!source) return null
  if (!drawn.has(source)) {
    const loading = fitIcon(source).then(toBytes).catch(() => { drawn.delete(source); return null })
    drawn.set(source, loading)
  }
  return drawn.get(source)!
}

const buildJob = async (doc: ScriptDoc, kind: OfficialKind, size: PageSize, look: SheetLook): Promise<OfficialJob> => {
  const customs = doc.characterIds.map((id) => doc.customs[id]).filter((c) => c !== undefined)
  const pictures = (await Promise.all(customs.map(async (c) => [c.id, await picture(c)] as const))).filter((p): p is [string, Uint8Array] => p[1] !== null)
  const has = new Set(pictures.map(([id]) => id))
  const script = (toScriptJson({ ...doc, meta: { ...doc.meta, imageBaseUrl: undefined } }) as OfficialJob['script'])
    .map((c) => (typeof c === 'object' && c.id !== '_meta' ? { ...c, image: has.has(String(c.id)) ? `/external-images/${String(c.id)}` : undefined } : c))
  return { base: asset('.'), script, options: toolOptions(kind, size, look), icons: officialIcons(doc), pictures, fancy: look !== 'classic' ? { size, look, pages: kind === 'all' ? ['player', 'paper'] : [kind === 'player' ? 'player' : 'paper'] } : undefined }
}

/** Turns the engine's one long drawing into a document with a section per page, like those from buildDocument. */
export const toPages = (svg: string, title: string, size: PageSize): string => {
  // As HTML, because the engine's drawing isn't strict XML.
  const drawing = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg')
  if (!drawing) throw new Error('nothing was drawn')
  // Selectable text and scripts are for the engine's own viewer.
  drawing.querySelectorAll('script, foreignObject').forEach((e) => e.remove())
  const shared = [...drawing.children].filter((e) => !e.classList.contains('typst-page')).map((e) => e.outerHTML).join('')
  const pages = [...drawing.querySelectorAll(':scope > .typst-page')].map((page) => {
    const [w, h] = [page.getAttribute('data-page-width'), page.getAttribute('data-page-height')]
    page.removeAttribute('transform')
    return `<section class="page"><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:h5="http://www.w3.org/1999/xhtml" class="typst-doc" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${shared}${page.outerHTML}</svg></section>`
  })
  const name = document.createElement('i')
  name.textContent = title
  return `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${name.innerHTML}</title><style>${documentCss(size)}</style></head><body>${pages.join('')}</body></html>`
}

let worker: Worker | undefined
let count = 0
const ask = (job: OfficialJob): Promise<{ pdf: Uint8Array; svg: string }> => new Promise((done, fail) => {
  worker ??= new Worker(new URL('./official.worker.ts', import.meta.url), { type: 'module' })
  const current = worker
  const id = ++count
  const stop = (): void => { current.removeEventListener('message', hear); current.removeEventListener('error', crash) }
  const hear = ({ data }: MessageEvent<OfficialReply>): void => {
    if (data.id !== id) return
    stop()
    if ('error' in data) fail(new Error(data.error))
    else done(data)
  }
  const crash = (e: ErrorEvent): void => { stop(); if (worker === current) { current.terminate(); worker = undefined } fail(new Error(e.message || 'The PDF maker stopped.')) }
  current.addEventListener('message', hear)
  current.addEventListener('error', crash)
  current.postMessage({ id, job })
})

let last: Promise<unknown> = Promise.resolve()
/** Makes the pages. `signal` drops a request that a newer one replaced before its turn came. */
export const officialPages = (doc: ScriptDoc, kind: OfficialKind, size: PageSize, look: SheetLook = 'classic', signal?: AbortSignal): Promise<OfficialPages> => {
  const turn = last.then(async () => {
    signal?.throwIfAborted()
    try {
      const { pdf, svg } = await ask(await buildJob(doc, kind, size, look))
      return { pdf, html: toPages(svg, doc.meta.name.trim() || 'Untitled script', size) }
    } catch (e) {
      console.warn('Official PDF:', e)
      throw new Error("The official PDF couldn't be made. Check your connection and try again.")
    }
  })
  last = turn.catch(() => undefined)
  return turn
}
