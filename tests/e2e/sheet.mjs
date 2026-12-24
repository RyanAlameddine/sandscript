/** Printed documents, the Sheet view and the Night order view. `--shots` also writes pictures of both views. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch } from './launch.mjs'
import { AFTERDAWN, EXTRAS, FULL, HUGE, SMALL } from './fixtures-sheet.mjs'

const { page, context, problems, shot, store, close } = await launch('sheet')
const load = (doc, view) => store((s, [d, v]) => { s.getState().loadDoc(d, null); s.getState().setView(v) }, [doc, view])
const order = (night) => page.$$eval(`.night__col[aria-label="${night}"] [data-step]`, (els) => els.map((e) => e.dataset.step))
const check = async (name, work) => { const t = Date.now(); await work(); console.log(`ok  ${name} (${Date.now() - t} ms)`) }

const paper = await context.newPage()
await paper.goto(page.url())
const open = async (doc, kind, options) => {
  const html = await page.evaluate(async ([d, k, o]) => (await import('/src/output/documents.tsx')).buildDocument(d, k, o), [doc, kind, options])
  await paper.setContent(html, { waitUntil: 'load' })
  await paper.evaluate(() => document.fonts.ready)
  return paper.$$eval('.page', (pages) => pages.map((p) => {
    const body = p.querySelector('.body')
    const top = body?.getBoundingClientRect().top ?? 0
    return {
      overflow: p.scrollHeight - p.clientHeight, wide: p.scrollWidth - p.clientWidth,
      body: body ? Math.max(0, ...[...body.children].map((c) => c.getBoundingClientRect().bottom - top)) - body.clientHeight : 0,
      bodyWide: body ? body.scrollWidth - body.clientWidth : 0
    }
  }))
}

await check('no document overflows its pages, in the browser or in the PDF', async () => {
  const cases = [
    [SMALL, 'sheet', 1], [FULL, 'sheet', 1], [EXTRAS, 'sheet', 2], [HUGE, 'sheet', 2],
    [SMALL, 'night', 2], [FULL, 'night', 2], [HUGE, 'night'], [AFTERDAWN, 'night'], [FULL, 'almanac', 2], [FULL, 'tokens'], [HUGE, 'tokens']
  ]
  for (const [i, [doc, kind, count]] of cases.entries()) for (const pageSize of ['A4', 'Letter']) {
    const style = ['desert', 'parchment', 'plain'][i % 3]
    const label = `${doc.characterIds.length} characters, ${kind}, ${pageSize}, ${style}`
    const pages = await open(doc, kind, { pageSize, style })
    if (count) assert.equal(pages.length, count, `${label}: page count`)
    for (const p of pages) assert.ok(p.overflow <= 0 && p.wide <= 0 && p.body <= 1 && p.bodyWide <= 0, `${label}: overflow ${JSON.stringify(p)}`)
    const pdf = (await paper.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1')
    assert.equal((pdf.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length, pages.length, `${label}: PDF pages`)
  }
})
await check('the official format: nothing is cut off or runs into its neighbour', async () => {
  for (const [doc, count] of [[SMALL, 2], [FULL, 2], [EXTRAS, 2], [HUGE, 3], [AFTERDAWN, 2]]) for (const pageSize of ['A4', 'Letter']) {
    const label = `${doc.characterIds.length} characters, ${pageSize}`
    const pages = await open(doc, 'sheet', { pageSize, style: 'standard' })
    assert.equal(pages.length, count, label)
    for (const p of pages) assert.ok(p.overflow <= 0 && p.wide <= 0, `${label}: overflow ${JSON.stringify(p)}`)
    const wrong = await paper.evaluate(() => {
      const box = (e) => e.getBoundingClientRect()
      const out = []
      for (const row of document.querySelectorAll('.s-row')) {
        const [r, name, text] = [box(row), box(row.querySelector('h3')), box(row.querySelector('p'))]
        if (text.height > r.height + 1 || name.height > r.height + 1) out.push(`tall: ${row.dataset.character}`)
        if (row.querySelector('h3').scrollWidth > name.width + 1 || name.right > text.left) out.push(`wide: ${row.dataset.character}`)
        const icons = row.querySelector('.s-partners')
        const next = row.parentElement.nextElementSibling?.querySelector('h3')
        if (icons && next && box(icons).bottom > box(next).top + 2) out.push(`icons: ${row.dataset.character}`)
      }
      for (const body of document.querySelectorAll('.s-body')) if (Math.max(0, ...[...body.children].map((c) => box(c).bottom)) > box(body).bottom + 1) out.push('body')
      for (const li of document.querySelectorAll('.s-night li')) if (box(li.lastElementChild).height > box(li).height + 1 || li.lastElementChild.scrollWidth > box(li.lastElementChild).width + 1) out.push(`night: ${li.dataset.step}`)
      if (box(document.querySelector('.s-notes')).bottom > box(document.querySelector('.s-recommended')).top) out.push('notes')
      return out
    })
    assert.deepEqual(wrong, [], label)
    const pdf = (await paper.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1')
    assert.equal((pdf.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length, count, `${label}: PDF pages`)
  }
})
await paper.close()

await check('the preview follows the script and keeps its place', async () => {
  await load(HUGE, 'sheet')
  const pages = () => page.frameLocator('.sheet iframe').locator('.page').count()
  await page.waitForFunction(() => document.querySelector('.sheet iframe')?.contentDocument?.querySelectorAll('.page').length === 3)
  await page.$eval('.sheet__stage', (e) => { e.scrollTop = 500 })
  await store((s) => s.getState().setMeta({ name: 'Renamed at dusk' }))
  await page.waitForFunction(() => document.querySelector('.sheet iframe').contentDocument.querySelector('h1')?.textContent === 'Renamed at dusk')
  assert.equal(await page.$eval('.sheet__stage', (e) => e.scrollTop), 500)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByRole('button', { name: 'Fit width' }).click()
  await page.getByRole('button', { name: /^Night sheet/ }).click()
  await page.getByText('3 pages').waitFor()
  assert.equal(await pages(), 3)
})

await check('pages save as pictures', async () => {
  await store((s) => s.getState().setSettings({ sheetStyle: 'desert' }))
  await load(FULL, 'sheet')
  await page.getByRole('button', { name: /^Player sheet/ }).click()
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as picture' }).click()])
  const png = readFileSync(await file.path())
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1587, 2245])
  // Drawn, not blank: the sheet has many colours.
  const colours = await page.evaluate(async (b64) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
    const c = new OffscreenCanvas(200, 280).getContext('2d')
    c.drawImage(bitmap, 0, 0, 200, 280)
    const { data } = c.getImageData(0, 0, 200, 280)
    const seen = new Set()
    for (let i = 0; i < data.length; i += 4) seen.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`)
    return seen.size
  }, png.toString('base64'))
  assert.ok(colours > 60, `only ${colours} colours`)
  await store((s) => s.getState().setSettings({ sheetStyle: 'standard' }))
  const [zip] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as pictures' }).click()])
  assert.match(zip.suggestedFilename(), /pages\.zip$/)
})

await check('a picture that cannot be shared falls back to the team icon', async () => {
  const url = 'https://pictures.invalid/worm.png'
  const doc = structuredClone(FULL)
  doc.customs.sandrider.art = { kind: 'url', urls: [url] }
  const size = await page.evaluate(async (d) => {
    const m = await import('/src/output/documents.tsx')
    return (await m.documentToPngs(m.buildDocument(d, 'sheet', { pageSize: 'A4' }), 'A4', 1))[0].size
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
  await page.waitForTimeout(150)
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
  await page.waitForTimeout(150)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(300)
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  assert.deepEqual((await order('First night')).slice(-2), ['dawn', dragged.at(-2)])

  await page.getByRole('button', { name: 'Reset to automatic' }).click()
  assert.deepEqual(await order('First night'), before)
  assert.equal(await store((s) => !!s.getState().doc.firstNight), false)
})

await check('Leviathan and Vizier act after dawn, in the view and in print', async () => {
  const doc = AFTERDAWN
  await load(doc, 'night')
  await page.waitForSelector('[data-step="leviathan"]')
  const shown = await order('First night')
  assert.deepEqual(new Set(shown.slice(shown.indexOf('dawn') + 1)), new Set(['leviathan', 'vizier']))
  const printed = await page.evaluate(async (d) => {
    const html = (await import('/src/output/documents.tsx')).buildDocument(d, 'night', { pageSize: 'A4' })
    const first = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.page')[0]
    return [...first.querySelectorAll('[data-block]')].map((e) => e.dataset.block)
  }, doc)
  assert.deepEqual(printed, shown)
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
