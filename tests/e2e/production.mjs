/** Walks the built site (dist/) under a sub-path, as GitHub Pages serves it, using only what a visitor can click. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch } from './launch.mjs'
const { page, store, shot, close, problems } = await launch('production', { dist: true })
const missing = []
page.on('response', (r) => { if (r.status() >= 400) missing.push(r.url()) })
const step = (name) => console.log('ok ', name)
try {
  await shot('1-empty')
  const search = page.locator('[data-search]')
  for (const name of ['Washerwoman', 'Empath', 'Fortune Teller', 'Monk', 'Butler', 'Poisoner', 'Imp']) { await search.fill(name); await search.press('Enter') }
  assert.equal(await store((s) => s.getState().doc.characterIds.length), 7)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length), 0)
  step('adds characters by search, with art')

  await search.fill('')
  await page.getByRole('button', { name: /^New/ }).filter({ hasText: 'New character' }).first().click()
  await page.keyboard.type('Water Seller')
  assert.equal(await store((s) => s.getState().studio !== null), true)
  await page.getByLabel('Ability', { exact: true }).fill('Each night, choose a player: they are thirsty tomorrow.')
  await shot('2-studio')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForFunction(() => !window.__store.getState().studio)
  assert.ok((await store((s) => s.getState().doc.characterIds)).includes('waterseller'))
  step('typing straight away names a new character, and it lands on the script')

  await page.getByLabel('Script name').fill('Desert Test')
  await page.waitForTimeout(700); await page.goto(`${page.url()}?from=chat`); // as links shared elsewhere often end
  await page.waitForSelector('.app')
  assert.equal(await store((s) => s.getState().doc.meta.name), 'Desert Test')
  assert.equal(await store((s) => s.getState().doc.characterIds.length), 8)
  step('work survives a reload')

  await page.getByRole('button', { name: 'Night order', exact: true }).click(); await shot('3-night')
  await page.getByRole('button', { name: 'Sheet', exact: true }).click()
  await page.waitForTimeout(800); await shot('4-sheet')
  await page.waitForFunction(() => document.querySelector('.sheet iframe')?.contentDocument?.querySelectorAll('.typst-page').length === 1, null, { timeout: 30_000 })
  await page.waitForTimeout(300); await shot('4-sheet')
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PDF' }).click()])
  assert.equal(pdf.suggestedFilename(), 'Desert Test.pdf')
  assert.equal(readFileSync(await pdf.path()).subarray(0, 5).toString(), '%PDF-')
  await page.locator('.sheet__kinds').getByRole('button', { name: /^Tokens/ }).click()
  await page.waitForTimeout(800); await shot('4-tokens')
  const frame = page.frameLocator('iframe').first()
  assert.match(await frame.locator('body').innerText(), /Water Seller/i)
  assert.equal(await frame.locator('body').evaluate(async (b) => { await b.ownerDocument.fonts.ready; return [...b.ownerDocument.images].filter((i) => i.naturalWidth === 0).length }), 0)
  step('makes the official PDF, and tokens render with their art')

  await page.getByRole('button', { name: 'Export', exact: true }).click(); await shot('5-export')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download JSON' }).click()])
  const json = JSON.parse(readFileSync(await file.path(), 'utf8'))
  assert.equal(json[0].name, 'Desert Test'); assert.ok(json.includes('washerwoman')); assert.ok(json.some((c) => c.id === 'waterseller'))
  step(`exports ${file.suggestedFilename()}`)
  assert.deepEqual(missing, []); assert.deepEqual(problems, [])
  console.log('production: ok')
} catch (e) { await shot('failure'); console.error(e); process.exitCode = 1 } finally { await close() }
process.exit()
