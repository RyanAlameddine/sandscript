/** Printed documents, the Sheet view and the Night order view. `--shots` also writes pictures of both views. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch } from './launch.mjs'
import { AFTERDAWN, EXTRAS, FULL, HUGE, SMALL } from './fixtures-sheet.mjs'

const { page, context, problems, shot, store, close } = await launch('sheet')
const load = (doc, view) => store((s, [d, v]) => { s.getState().loadDoc(d, null); s.getState().setView(v) }, [doc, view])
const order = (night) => page.$$eval(`.night__col[aria-label="${night}"] [data-step]`, (els) => els.map((e) => e.dataset.step))
const check = async (name, work) => { const t = Date.now(); await work(); console.log(`ok  ${name} (${Date.now() - t} ms)`) }

const shotIfAsked = async (name) => { if (process.argv.includes('--shots')) { await page.waitForTimeout(300); await shot(name) } }

const paper = await context.newPage()
await paper.goto(page.url())
const open = async (doc, kind, options) => {
  const html = await page.evaluate(async ([d, k, o]) => (await import('/src/output/documents.tsx')).buildDocument(d, k, o), [doc, kind, options])
  await paper.setContent(html, { waitUntil: 'load' })
  await paper.evaluate(() => document.fonts.ready)
  // Almanac entries sit in columns; anything else sits in the page itself.
  return paper.$$eval('.page', (pages) => pages.map((p) => {
    const cols = [...p.querySelectorAll('.col')]
    return {
      overflow: p.scrollHeight - p.clientHeight, wide: p.scrollWidth - p.clientWidth,
      body: Math.max(0, ...cols.map((c) => Math.max(0, ...[...c.children].map((e) => e.getBoundingClientRect().bottom - c.getBoundingClientRect().top)) - c.clientHeight)),
      bodyWide: Math.max(0, ...cols.map((c) => c.scrollWidth - c.clientWidth))
    }
  }))
}

await check('no document overflows its pages, in the browser or in the PDF', async () => {
  const cases = [
    [SMALL, 'almanac', 1], [FULL, 'almanac', 2], [HUGE, 'almanac', 2], [SMALL, 'tokens'], [FULL, 'tokens'], [HUGE, 'tokens']
  ]
  for (const [i, [doc, kind, count]] of cases.entries()) for (const pageSize of ['A4', 'Letter']) {
    const look = ['dune', 'fancy', 'classic'][i % 3]
    const label = `${doc.characterIds.length} characters, ${kind}, ${pageSize}, ${look}`
    const pages = await open(doc, kind, { pageSize, look })
    if (count) assert.equal(pages.length, count, `${label}: page count`)
    for (const p of pages) assert.ok(p.overflow <= 0 && p.wide <= 0 && p.body <= 1 && p.bodyWide <= 0, `${label}: overflow ${JSON.stringify(p)}`)
    const pdf = (await paper.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1')
    assert.equal((pdf.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length, pages.length, `${label}: PDF pages`)
  }
})
await paper.close()

const pick = (name) => page.locator('.sheet__kinds').getByRole('button', { name }).click()
const pagesShown = (n) => page.waitForFunction((k) => document.querySelector('.sheet iframe')?.contentDocument?.querySelectorAll('.typst-page').length === k, n, { timeout: 30_000 })
const savePdf = async () => {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()])
  const pdf = readFileSync(await file.path()).toString('latin1')
  assert.match(pdf, /^%PDF-/)
  return { name: file.suggestedFilename(), pages: (pdf.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length, size: /\/MediaBox\s*\[([^\]]+)\]/.exec(pdf)?.[1].trim().split(/\s+/).slice(2).map((n) => Math.round(Number(n))) }
}
await check('each sheet has its own page, and the PDF has them all, made here', async () => {
  const outside = []
  const listen = (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).host !== new URL(page.url()).host) outside.push(r.url()) }
  context.on('request', listen)
  await load(EXTRAS, 'sheet')
  await pagesShown(1)
  await shotIfAsked('official')
  assert.deepEqual(await savePdf(), { name: 'The Spice Must Flow.pdf', pages: 4, size: [595, 842] })
  await pick(/^Storyteller sheet/)
  await pagesShown(1)
  await shotIfAsked('storyteller')
  await page.getByRole('button', { name: 'Letter', exact: true }).click()
  await pick(/^Night sheet/)
  await pagesShown(2)
  assert.deepEqual(await savePdf(), { name: 'The Spice Must Flow.pdf', pages: 4, size: [612, 792] })
  await page.getByRole('button', { name: 'A4', exact: true }).click()
  await pick(/^Player sheet/)
  context.off('request', listen)
  assert.deepEqual(outside.filter((u) => !u.includes('botcscriptcheck')), [])
})

await check('the fancy looks fit any script on one player page', async () => {
  for (const [doc, name, look] of [[HUGE, 'huge', 'Fancy'], [SMALL, 'small', 'Dune'], [EXTRAS, 'extras', 'Dune']]) {
    await load(doc, 'sheet')
    await page.getByRole('button', { name: look, exact: true }).click()
    await page.waitForFunction((title) => { const d = document.querySelector('.sheet iframe')?.contentDocument; return d?.title === title && d.querySelectorAll('.typst-page').length === 1 && [...d.querySelectorAll('image')].some((i) => /^data:image\/jpe?g/.test(i.getAttribute('href') ?? i.getAttribute('xlink:href') ?? '')) }, doc.meta.name, { timeout: 30_000 })
    await shotIfAsked(`fancy-${name}`)
    if (doc !== HUGE) assert.equal((await savePdf()).pages, 4)
  }
  await page.getByRole('button', { name: 'Classic', exact: true }).click()
  await page.waitForFunction(() => { const d = document.querySelector('.sheet iframe')?.contentDocument; return d?.querySelector('.typst-page') && ![...d.querySelectorAll('image')].some((i) => /^data:image\/jpe?g/.test(i.getAttribute('href') ?? i.getAttribute('xlink:href') ?? '')) }, null, { timeout: 30_000 })
})

await check('text and pictures the layouts would choke on still make a PDF', async () => {
  const c = { ...FULL.customs.sandrider, ability: 'Pay $5 @ dusk_ `now` <soon> \\ #1 [+1 Outsider]', firstNightReminder: 'Show #3 & $2 @once.', firstNight: 5, art: { kind: 'image', dataUrl: 'data:image/png;base64,bm90IGEgcGljdHVyZQ==' } }
  await load({ ...FULL, customs: { ...FULL.customs, sandrider: c } }, 'sheet')
  await pagesShown(1)
  assert.equal((await savePdf()).pages, 4)
})

await check('uploaded pictures get the border official icons have', async () => {
  const fills = await page.evaluate(async () => {
    const { fitIcon } = await import('/src/output/official.ts')
    const svg = (body) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${body}</svg>`)}`
    return Promise.all(['<rect width="100" height="100"/>', '<rect x="60" width="40" height="80"/>', '<rect x="30" y="30" width="40" height="40"/>'].map(async (body) => {
      const img = new Image(); img.src = await fitIcon(svg(body)); await img.decode()
      const c = new OffscreenCanvas(100, 100), g = c.getContext('2d'); g.drawImage(img, 0, 0, 100, 100)
      const { data } = g.getImageData(0, 0, 100, 100); const xs = [], ys = []
      for (let i = 0; i < 10000; i++) if (data[i * 4 + 3] > 127) { xs.push(i % 100); ys.push(Math.floor(i / 100)) }
      return [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1]
    }))
  })
  const near = (got, want) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= 1, `${got} instead of ${want}`))
  near(fills[0], [19, 81, 19, 81]); near(fills[1], [35, 66, 19, 81]); near(fills[2], [30, 70, 30, 70])
})

await check('the preview follows the script and keeps its place', async () => {
  await load(HUGE, 'sheet')
  await pick(/^Almanac/)
  await page.waitForFunction(() => document.querySelector('.sheet iframe')?.contentDocument?.querySelectorAll('.page').length === 2)
  await page.$eval('.sheet__stage', (e) => { e.scrollTop = 500 })
  await store((s) => s.getState().setMeta({ name: 'Renamed at dusk' }))
  await page.waitForFunction(() => document.querySelector('.sheet iframe').contentDocument.querySelector('.mast h1')?.textContent === 'Renamed at dusk')
  assert.equal(await page.$eval('.sheet__stage', (e) => e.scrollTop), 500)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByRole('button', { name: 'Fit width' }).click()
  await pick(/^Tokens/)
  await page.waitForFunction(() => document.querySelector('.sheet iframe').contentDocument.querySelector('.cut'))
})

await check('pages save as pictures', async () => {
  await load(SMALL, 'sheet')
  await store((s, c) => { s.getState().loadDoc({ ...s.getState().doc, characterIds: [...s.getState().doc.characterIds, 'sandrider'], customs: { sandrider: c } }, null); s.getState().setView('sheet') }, FULL.customs.sandrider)
  await pick(/^Almanac/)
  await page.getByText('1 page', { exact: true }).waitFor()
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as picture' }).click()])
  const png = readFileSync(await file.path())
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1587, 2245])
  // Drawn, not blank: the page has many colours.
  const colours = await page.evaluate(async (b64) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
    const c = new OffscreenCanvas(200, 280).getContext('2d')
    c.drawImage(bitmap, 0, 0, 200, 280)
    const { data } = c.getImageData(0, 0, 200, 280)
    const seen = new Set()
    for (let i = 0; i < data.length; i += 4) seen.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`)
    return seen.size
  }, png.toString('base64'))
  assert.ok(colours > 25, `only ${colours} colours`)
})

await check('a picture that cannot be shared falls back to the team icon', async () => {
  const url = 'https://pictures.invalid/worm.png'
  const doc = structuredClone(FULL)
  doc.customs.sandrider.art = { kind: 'url', urls: [url] }
  const size = await page.evaluate(async (d) => {
    const m = await import('/src/output/documents.tsx')
    return (await m.documentToPngs(m.buildDocument(d, 'almanac', { pageSize: 'A4' }), 'A4', 1))[0].size
  }, doc)
  assert.ok(size > 50_000)
})

await check('steps move by keyboard and by drag', async () => {
  await load(FULL, 'night')
  await page.waitForSelector('.night__step')
  const before = await order('First night')
  assert.equal(before[0], 'dusk')
  assert.equal(before.at(-1), 'dawn')
  const grip = (id) => page.locator(`.night__col[aria-label="First night"] [data-step="${id}"] .night__grip`)

  await grip(before[1]).focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(400) // the list measures itself after a pick-up
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(300)
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  const keyed = await order('First night')
  assert.deepEqual(keyed.slice(0, 3), ['dusk', before[2], before[1]])
  await page.getByText('Your own order').waitFor()

  const from = await grip(keyed[1]).boundingBox()
  await page.mouse.move(from.x + 10, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(from.x + 10, from.y + 60, { steps: 4 })
  const target = await grip(keyed[4]).boundingBox()
  await page.mouse.move(from.x + 10, target.y + target.height - 8, { steps: 8 })
  if (process.argv.includes('--shots')) await shot('night-drag')
  await page.mouse.up()
  await page.waitForTimeout(300)
  const dragged = await order('First night')
  assert.equal(dragged.indexOf(keyed[1]), 4)

  // A character can be moved past dawn and back; dawn itself has no handle.
  assert.equal(await page.locator('[data-step="dawn"] button').count(), 0)
  await grip(dragged.at(-2)).focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(400) // the list measures itself after a pick-up
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(300)
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  assert.deepEqual((await order('First night')).slice(-2), ['dawn', dragged.at(-2)])

  await page.getByRole('button', { name: 'Reset to automatic' }).click()
  assert.deepEqual(await order('First night'), before)
  assert.equal(await store((s) => !!s.getState().doc.firstNight), false)
})

await check('Leviathan and Vizier act after dawn', async () => {
  const doc = AFTERDAWN
  await load(doc, 'night')
  await page.waitForSelector('[data-step="leviathan"]')
  const shown = await order('First night')
  assert.deepEqual(new Set(shown.slice(shown.indexOf('dawn') + 1)), new Set(['leviathan', 'vizier']))
  if (process.argv.includes('--shots')) await shot('night-after-dawn')
})

await check('homebrew opens in the studio from its missing instruction', async () => {
  await page.locator('[data-step="facedancer"]').getByRole('button', { name: 'Write one' }).click()
  assert.equal(await store((s) => s.getState().studio?.original?.id), 'facedancer')
  await store((s) => s.getState().closeStudio())
})

if (process.argv.includes('--shots')) {
  for (const theme of ['dark', 'light']) for (const [w, h] of [[1440, 900], [1024, 720], [390, 800]]) {
    await page.setViewportSize({ width: w, height: h })
    await store((s, t) => { s.getState().setSettings({ theme: t }); s.getState().setNightOrder('otherNight', ['imp', 'poisoner']) }, theme)
    for (const view of ['night', 'sheet']) {
      await store((s, v) => s.getState().setView(v), view)
      await page.waitForTimeout(700)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${view} is too wide at ${w}`)
      await shot(`${view}-${theme}-${w}`)
    }
  }
}
const unexpected = problems.filter((p) => !/Failed to load resource|pictures\.invalid/.test(p))
assert.deepEqual(unexpected, [])
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))])
process.exit(0)
