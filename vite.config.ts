import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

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

/** The commit of the script checker submodule, known even when it isn't checked out. */
const checkerCommit = execFileSync('git', ['ls-tree', 'HEAD', 'vendor/botcscriptcheck'], { cwd: import.meta.dirname, encoding: 'utf8' }).split(/\s+/)[2] ?? ''

export default defineConfig({
  define: { __CHECKER_COMMIT__: JSON.stringify(checkerCommit) },
  // Relative URLs, so the site works at any path, e.g. user.github.io/repo/.
  base: './',
  plugins: [react(), officialIcons()],
  resolve: { alias: { '@shared': at('src/shared'), '@official': OFFICIAL, '@': at('src') } },
  server: { watch: { ignored: ['**/vendor/**'] } },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'] }
})
