/**
 * Makes the official PDF of every script in examples/ and adds it to the built site as examples/<name>.pdf.
 * Runs after the build, in a headless browser, with the same code the app uses.
 *   node scripts/example-pdfs.mjs
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

/** Scripts with a look of their own (`src/output/looks.ts`). The rest are Classic. */
const LOOKS = { 'Plans within Plans': 'dune' }

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
if (!existsSync('dist/index.html')) throw new Error('Build the site first: npm run build')
const names = existsSync('examples') ? readdirSync('examples').filter((f) => f.endsWith('.sandscript')).map((f) => f.slice(0, -'.sandscript'.length)) : []

const makePdf = async ([content, look]) => {
  const [{ readProject }, { officialPages }] = await Promise.all([import('/src/lib/scriptJson.ts'), import('/src/output/official.ts')])
  const { pdf } = await officialPages(readProject(content), 'all', 'A4', look)
  const url = await new Promise((done) => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.readAsDataURL(new Blob([pdf])) })
  return url.slice(url.indexOf(',') + 1)
}

if (names.length) {
  const server = await (await createServer({ logLevel: 'error', cacheDir: 'node_modules/.vite-examples', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } })).listen()
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', timeout: 120_000 })
  const page = await browser.newPage()
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(`[${m.type()}]`, m.text()) })
  // An empty page is enough: the app itself isn't needed.
  await page.route('**/empty.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/empty.html`)
  mkdirSync('dist/examples', { recursive: true })
  for (const name of names) {
    const pdf = await page.evaluate(makePdf, [readFileSync(`examples/${name}.sandscript`, 'utf8'), LOOKS[name] ?? 'classic']).catch((e) => { throw new Error(`examples/${name}.sandscript: ${e.message}`) })
    writeFileSync(`dist/examples/${name}.pdf`, Buffer.from(pdf, 'base64'))
    console.log(`Made examples/${name}.pdf`)
  }
  await browser.close()
}
process.exit()
