/** Runs the official Script Tool's page layouts through the engine it uses, away from the page so that typing never stutters. */
import compilerWasm from '@myriaddreamin/typst-ts-web-compiler/wasm?url'
import rendererWasm from '@myriaddreamin/typst-ts-renderer/wasm?url'
import { createTypstCompiler, createTypstFontBuilder, type TypstCompiler } from '@myriaddreamin/typst.ts/compiler'
import { disableDefaultFontAssets } from '@myriaddreamin/typst.ts/options.init'
import { createTypstRenderer, type TypstRenderer } from '@myriaddreamin/typst.ts/renderer'
import jinxes from '@official/resources/data/jinxes.json?raw'
import nightsheet from '@official/resources/data/nightsheet.json?raw'
import roles from '@official/resources/data/roles.json?raw'
import type { PageSize } from '@shared/types'
import { drawFancy } from './fancy-art'
import { flourish, seal } from './fancy-flourish'
import { CORNERS } from './fancy-foliage'
import { FANCY_THEMES } from './fancy-themes'
import fancy from './fancy.typ?raw'
import { TOOL_FONTS, TOOL_ICONS, TOOL_PAPER } from './official-files'

export interface OfficialJob {
  /** Address of the site's folder. */
  base: string
  script: Record<string, unknown>[]
  options: object
  /** Official characters' icons the pages may use: where the layouts look for each, and the file it is on this site. */
  icons: [path: string, file: string][]
  /** Homebrew icons by character id. */
  pictures: [id: string, bytes: Uint8Array][]
  /** The fancy backgrounds the pages need. */
  fancy?: { size: PageSize; look: keyof typeof FANCY_THEMES; pages: ('player' | 'paper')[] }
}
export type OfficialReply = { id: number } & ({ pdf: Uint8Array; svg: string } | { error: string })

const MAIN = '/main.typ'
/** The form the engine's loader asks for; it accepts a bare address, but complains. */
const wasm = (url: string): WebAssembly.Module => ({ module_or_path: url }) as unknown as WebAssembly.Module
/** The tool's own English wording, where its layouts don't already fall back to it. */
const TRANSLATIONS = {
  'script-name-placeholder': 'Untitled script', 'by-author-isolated': 'by', print: { 'not-first-night': '* Not the first night' },
  keyword: {
    player: 'Player|Players', townsfolk: 'Townsfolk|Townsfolk', outsider: 'Outsider|Outsiders', minion: 'Minion|Minions', demon: 'Demon|Demons',
    traveller: 'Traveller|Travellers', loric: 'Loric|Loric', fabled: 'Fabled|Fabled', 'first-night': 'First Night', 'other-nights': 'Other Nights'
  }
}
const json = (value: unknown): Uint8Array => new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value))

const get = async (url: string): Promise<Response> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}
const bytes = async (url: string): Promise<Uint8Array> => new Uint8Array(await (await get(url)).arrayBuffer())

interface Engine { compiler: TypstCompiler; renderer: TypstRenderer; loaded: Set<string> }
const start = async (base: string): Promise<Engine> => {
  const compiler = createTypstCompiler()
  const renderer = createTypstRenderer()
  const builder = createTypstFontBuilder()
  const sources = get(`${base}official/typstFiles.txt`).then((r) => r.text()).then((list) =>
    Promise.all(list.split('\n').filter(Boolean).map(async (name) => [name, await (await get(`${base}official/${name}`)).text()] as const)))
  const [files, fonts, icons] = await Promise.all([
    sources,
    Promise.all(TOOL_FONTS.map((f) => bytes(`${base}official/fonts/${f}`))),
    Promise.all(TOOL_ICONS.map(async (name) => [name, await bytes(`${base}official/icons/${name}.webp`)] as const)),
    compiler.init({ getModule: () => wasm(compilerWasm), beforeBuild: [disableDefaultFontAssets()] }),
    renderer.init({ getModule: () => wasm(rendererWasm) })
  ])
  await builder.init({ getModule: () => wasm(compilerWasm) })
  for (const font of fonts) await builder.addFontData(font)
  await builder.build(async (resolver) => compiler.setFonts(resolver))
  for (const [name, source] of files) compiler.addSource(`/${name}`, source)
  compiler.addSource('/themes/fancy-sandscript.typ', fancy)
  for (const [name, icon] of icons) compiler.mapShadow(`/icons/${name}.webp`, icon)
  compiler.mapShadow('/data/roles.json', json(roles))
  compiler.mapShadow('/data/jinxes.json', json(jinxes))
  compiler.mapShadow('/data/nightsheet.json', json(nightsheet))
  compiler.mapShadow('/translations.json', json(TRANSLATIONS))
  return { compiler, renderer, loaded: new Set(TOOL_ICONS.map((name) => `/icons/${name}.webp`)) }
}

/** The layouts read abilities and reminders as Typst markup, where these characters mean something and can stop the whole PDF. */
const plain = (text: unknown): unknown => (typeof text === 'string' ? text.replace(/[\\$@`_<>~#]/g, '\\$&') : text)
const withPlainText = (script: OfficialJob['script']): OfficialJob['script'] => script.map((c) =>
  typeof c !== 'object' || c.id === '_meta' ? c : { ...c, ability: typeof c.ability === 'string' ? c.ability.replace(/[\\$@`_<>~]/g, '\\$&') : c.ability, firstNightReminder: plain(c.firstNightReminder), otherNightReminder: plain(c.otherNightReminder) })

const compile = async ({ compiler }: Engine, script: OfficialJob['script'], format: 'vector' | 'pdf'): Promise<Uint8Array> => {
  compiler.mapShadow('/script.json', json(script))
  const { result, diagnostics } = await compiler.compile({ mainFilePath: MAIN, format: format === 'pdf' ? 1 : 0, diagnostics: 'full' })
  if (!result) throw new Error(diagnostics?.find((d) => d.severity === 'error')?.message ?? 'nothing was compiled')
  return result
}

const drawn = new Map<string, Promise<Uint8Array>>()
/** Drawn once for each look and page size. */
const background = (base: string, page: 'player' | 'paper', { size, look }: NonNullable<OfficialJob['fancy']>): Promise<Uint8Array> => {
  const key = page + size + look
  const made = drawn.get(key) ?? get(`${base}official/${TOOL_PAPER}`).then((r) => r.blob()).catch(() => null).then((parchment) => drawFancy(page, size, FANCY_THEMES[look], parchment))
  drawn.set(key, made)
  made.catch(() => drawn.delete(key))
  return made
}

let engine: Promise<Engine> | undefined
const work = async (job: OfficialJob): Promise<{ pdf: Uint8Array; svg: string }> => {
  engine ??= start(job.base)
  const ready = await engine.catch((e: unknown) => { engine = undefined; throw e })
  const { compiler, renderer, loaded } = ready
  await Promise.all(job.icons.filter(([path]) => !loaded.has(path)).map(async ([path, file]) => { compiler.mapShadow(path, await bytes(job.base + file)); loaded.add(path) }))
  for (const [id, picture] of job.pictures) compiler.mapShadow(`/external-images/${id}`, picture)
  await Promise.all((job.fancy?.pages ?? []).map(async (page) => compiler.mapShadow(`/backgrounds/fancy-${page}.jpg`, await background(job.base, page, job.fancy!))))
  if (job.fancy) {
    const theme = FANCY_THEMES[job.fancy.look]
    for (const [name, drawing] of Object.entries({ ...CORNERS[theme.art](), flourish: flourish(theme.ink), seal: seal(theme.ink), lace: seal(theme.ink, 'lace'), face: seal(theme.ink, 'face') })) compiler.mapShadow(`/backgrounds/fancy-${name}.svg`, json(drawing))
  }
  compiler.mapShadow('/options.json', json(job.options))
  let { script } = job
  let artifact: Uint8Array
  try { artifact = await compile(ready, script, 'vector') } catch {
    script = withPlainText(script)
    artifact = await compile(ready, script, 'vector')
  }
  return { svg: await renderer.renderSvg({ format: 'vector', artifactContent: artifact }), pdf: await compile(ready, script, 'pdf') }
}

let queue: Promise<unknown> = Promise.resolve()
self.onmessage = ({ data: { id, job } }: MessageEvent<{ id: number; job: OfficialJob }>) => {
  queue = queue.then(() => work(job)).then(
    (done) => { postMessage({ id, ...done } satisfies OfficialReply) },
    (e: unknown) => { postMessage({ id, error: e instanceof Error ? e.message : String(e) } satisfies OfficialReply) }
  )
}
