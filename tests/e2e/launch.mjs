/**
 * Serves the app from an in-process Vite dev server on a free port and opens it in headless Edge with clean storage,
 * so several runs can happen at once.
 *   const { page, shot, store, close } = await launch('studio', { width, height, dist })
 * `store(fn, arg)` runs fn(useStore, arg) in the page. `shot(name)` writes .shots/<tag>-<name>.png.
 * `dist: true` serves the production build under a sub-path, as GitHub Pages does.
 */
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

const root = resolve(fileURLToPath(import.meta.url), '../../..')

export const launch = async (tag, { width = 1440, height = 900, dist = false } = {}) => {
  const options = { root, logLevel: 'error', cacheDir: `node_modules/.vite-${tag}` }
  const server = dist
    ? await preview({ ...options, base: '/some-repo/', preview: { port: 0, host: '127.0.0.1' } })
    : await (await createServer({ ...options, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } })).listen()
  const { port } = server.httpServer.address()
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' })
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const problems = []
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { problems.push(m.text()); console.log(`[${m.type()}]`, m.text()) } })
  page.on('pageerror', (e) => { problems.push(e.message); console.log('[pageerror]', e.message) })
  page.on('requestfailed', (r) => console.log('[requestfailed]', r.url()))
  await page.goto(`http://127.0.0.1:${port}${dist ? '/some-repo/' : '/'}`)
  // Vite may re-bundle dependencies during the first load and answer 504; a reload picks up the new bundle.
  await page.waitForSelector('.app', { timeout: 12_000 }).catch(async () => {
    problems.length = 0
    await page.reload()
    await page.waitForSelector('.app')
  })
  mkdirSync(join(root, '.shots'), { recursive: true })
  return {
    page, context, problems,
    shot: (name) => page.screenshot({ path: join(root, '.shots', `${tag}-${name}.png`) }),
    store: (fn, arg) => page.evaluate(`(${fn})(window.__store, ${JSON.stringify(arg ?? null)})`),
    close: async () => { await browser.close(); await (server.close ? server.close() : new Promise((r) => server.httpServer.close(r))) }
  }
}
