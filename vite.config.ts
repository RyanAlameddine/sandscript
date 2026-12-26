import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { TOOL_FONTS, TOOL_ICONS, TOOL_PAPER } from './src/output/official-files'

const at = (path: string): string => resolve(import.meta.dirname, path)
const OFFICIAL = at('vendor/botc-release')

/** Serves the official character icons from the botc-release submodule as `icons/<name>.webp`, and copies them into the build. */
const officialIcons = (): Plugin => {
  const root = join(OFFICIAL, 'resources/characters')
  if (!existsSync(root)) throw new Error('The official character data is missing. Run: git submodule update --init')
  const icons = new Map(readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.webp')).map((f) => [basename(f), join(root, f)]))
  return {
    name: 'official-icons',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = /^\/icons\/([\w-]+\.webp)(?:\?|$)/.exec(request.url ?? '')?.[1]
        const file = name && icons.get(name)
        if (!file) return next()
        response.setHeader('Content-Type', 'image/webp')
        response.end(readFileSync(file))
      })
    },
    generateBundle() {
      for (const [name, file] of icons) this.emitFile({ type: 'asset', fileName: `icons/${name}`, source: readFileSync(file) })
    }
  }
}

const TOOL = 'https://script.bloodontheclocktower.com'
const CACHE = at('node_modules/.cache/script-tool')
/**
 * Copies the official Script Tool's page layouts, fonts and a few icons into the site as `official/`, for the official PDF.
 * They come from the tool itself at every build, so they stay current and out of this repository. The last copy covers for a tool that is down.
 */
const scriptToolFiles = (): Plugin => {
  const read = async (path: string): Promise<Buffer> => {
    for (let tries = 3; ; tries--) {
      try {
        const response = await fetch(`${TOOL}${path}`, { signal: AbortSignal.timeout(20_000) })
        if (!response.ok) throw new Error(`${path} answered ${response.status}`)
        return Buffer.from(await response.arrayBuffer())
      } catch (e) { if (tries <= 1) throw e }
    }
  }
  const download = async (): Promise<Map<string, Buffer>> => {
    const names = (await read('/typst/typstFiles.txt')).toString().split(/\r?\n/).filter(Boolean)
    if (!names.includes('main.typ') || names.some((n) => !/^(?:[\w-]+\/)*[\w-]+\.typ$/.test(n))) throw new Error('its list of layouts has changed')
    // The icons only exist inside the tool's program, some as files beside it and some written into it.
    const program = /src="(\/assets\/index-[\w-]+\.js)"/.exec((await read('/')).toString())?.[1]
    if (!program) throw new Error('its program has moved')
    const code = (await read(program)).toString()
    const icon = async (name: string): Promise<Buffer> => {
      const variable = new RegExp(`assets/icons/${name}\\.webp":([\\w$]+)`).exec(code)?.[1]
      const value = variable && new RegExp(`[,\\s;]${variable.replaceAll('$', '\\$')}=\`(data:image/webp;base64,|/assets/)([^\`]+)\``).exec(code)
      if (!value) throw new Error(`its ${name} icon has moved`)
      return value[1].startsWith('data:') ? Buffer.from(value[2], 'base64') : read(value[1] + value[2])
    }
    const files = await Promise.all([
      ...names.map(async (n) => [n, await read(`/typst/${n}`)] as const),
      ...TOOL_FONTS.map(async (f) => [`fonts/${f}`, await read(`/typst/fonts/${f}`)] as const),
      ...TOOL_ICONS.map(async (n) => [`icons/${n}.webp`, await icon(n)] as const)
    ])
    const paper = await read(`/typst/${TOOL_PAPER}`).catch(() => null)
    if (paper) files.push([TOOL_PAPER, paper])
    else console.warn("The Script Tool's parchment is gone, so the fancy sheets will use plain paper.")
    return new Map([['typstFiles.txt', Buffer.from(names.join('\n'))], ...files])
  }
  /** The last copy, if it has everything this version of the app asks for. */
  const cached = (): Map<string, Buffer> | null => {
    if (!existsSync(join(CACHE, 'typstFiles.txt'))) return null
    const names = ['typstFiles.txt', ...readFileSync(join(CACHE, 'typstFiles.txt'), 'utf8').split('\n'), ...TOOL_FONTS.map((f) => `fonts/${f}`), ...TOOL_ICONS.map((n) => `icons/${n}.webp`)]
    return names.every((n) => existsSync(join(CACHE, n))) ? new Map([...names, ...(existsSync(join(CACHE, TOOL_PAPER)) ? [TOOL_PAPER] : [])].map((n) => [n, readFileSync(join(CACHE, n))])) : null
  }
  const refresh = async (): Promise<Map<string, Buffer>> => {
    try {
      const files = await download()
      // The list goes last: it marks a complete copy.
      for (const [name, data] of [...files].reverse()) { mkdirSync(dirname(join(CACHE, name)), { recursive: true }); writeFileSync(join(CACHE, name), data) }
      return files
    } catch (e) {
      const files = cached()
      if (!files) throw new Error(`The official Script Tool's files couldn't be copied: ${e instanceof Error ? e.message : String(e)}`)
      console.warn("The official Script Tool couldn't be reached, so its last copied files are used.", e)
      return files
    }
  }
  let ready: Promise<Map<string, Buffer>> | undefined
  return {
    name: 'script-tool-files',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = /^\/official\/([\w./-]+)(?:\?|$)/.exec(request.url ?? '')?.[1]
        if (!name) return next()
        ready ??= Promise.resolve(cached() ?? refresh())
        ready.then((files) => {
          const file = files.get(name)
          response.statusCode = file ? 200 : 404
          response.end(file)
        }, (e: unknown) => { ready = undefined; next(e) })
      })
    },
    async generateBundle() {
      for (const [name, source] of await refresh()) this.emitFile({ type: 'asset', fileName: `official/${name}`, source })
    }
  }
}

/** The commit of the script checker submodule, known even when it isn't checked out. */
const checkerCommit = execFileSync('git', ['ls-tree', 'HEAD', 'vendor/botcscriptcheck'], { cwd: import.meta.dirname, encoding: 'utf8' }).split(/\s+/)[2] ?? ''

export default defineConfig({
  define: { __CHECKER_COMMIT__: JSON.stringify(checkerCommit) },
  // Relative URLs, so the site works at any path, e.g. user.github.io/repo/.
  base: './',
  plugins: [react(), officialIcons(), scriptToolFiles()],
  resolve: { alias: { '@shared': at('src/shared'), '@official': OFFICIAL, '@': at('src') } },
  worker: { format: 'es' },
  // Only the PDF worker uses these. Found late, they would make the dev server swap modules under a running page.
  optimizeDeps: { include: ['compiler', 'options.init', 'renderer'].map((m) => `@myriaddreamin/typst.ts/${m}`) },
  server: { watch: { ignored: ['**/vendor/**'] } },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'] }
})
