/** The hand-off to the official Script Tool, all the way to its PDF. Needs the internet, so it isn't part of the build. */
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { launch } from './launch.mjs'
import { EXTRAS, FULL } from './fixtures-sheet.mjs'

const { page, context, shot, store } = await launch('script-tool')
const dialog = page.locator('dialog[open]')
// The tool can't reach this test's local server, so it gets the icons from here.
await context.route('**/glyphs/*.svg', async (r) => { const icon = await page.request.get(r.request().url()); await r.fulfill({ body: await icon.body(), contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' } }) })
/** Follows the dialog's own instructions. */
const follow = async (address, file, out) => {
  const tool = await context.newPage()
  tool.setDefaultTimeout(10_000)
  const icons = []
  tool.on('response', (r) => { if (r.url().includes('/glyphs/')) icons.push(r.status()) })
  await tool.goto(address)
  // The PDF maker only starts loading once the welcome tour is closed; Export PDF is disabled until then.
  if (!(await tool.evaluate(() => localStorage.getItem('tg_tours_complete')))) {
    await tool.getByText('Welcome!').waitFor()
    await tool.waitForTimeout(1500) // it ignores presses while it appears
    await tool.locator('.tg-dialog-close-btn').click()
    await tool.getByText('Welcome!').waitFor({ state: 'hidden' })
  }
  await tool.waitForTimeout(600)
  if (file) {
    await tool.locator('#import-button').click()
    const [chooser] = await Promise.all([tool.waitForEvent('filechooser', { timeout: 8000 }), tool.getByText('Click or drag & drop').click()])
    await chooser.setFiles(file)
  }
  await tool.getByText('Reverend Mother').first().waitFor()
  await tool.locator('#settings-button').click()
  const allow = tool.getByText('Allow External Images')
  await allow.waitFor()
  const box = tool.locator('input[type=checkbox]:near(:text("Allow External Images"), 200)').first()
  if (!(await tool.evaluate(() => localStorage.getItem('allow-external-images') === 'true'))) await box.click()
  assert.equal(await tool.evaluate(() => localStorage.getItem('allow-external-images')), 'true')
  await tool.mouse.click(1100, 870) // outside the settings box
  await allow.waitFor({ state: 'hidden', timeout: 5000 })
  await tool.waitForTimeout(500)
  await tool.locator('#export-button').click()
  const [pdf] = await Promise.all([tool.waitForEvent('download', { timeout: 40_000 }), tool.locator('.submenu-button', { hasText: 'Export PDF' }).click({ timeout: 25_000 })])
  await pdf.saveAs(out)
  assert.ok(statSync(out).size > 500_000)
  await tool.close()
  return icons
}
const openDialog = async (doc) => { await store((s, d) => { s.getState().loadDoc(d, null); s.getState().setView('sheet') }, doc); await page.getByRole('button', { name: 'Official PDF' }).click(); await dialog.waitFor() }

await openDialog(EXTRAS)
await shot('link')
const icons = await follow(await dialog.getByRole('link', { name: 'Open the Script Tool' }).getAttribute('href'), null, '.shots/official-link.pdf')
assert.ok(icons.length >= 4 && icons.every((s) => s === 200), `icons: ${icons}`)
console.log('ok   by link, with drawn icons')

await dialog.getByRole('button', { name: 'Close' }).click()
const uploaded = structuredClone(FULL)
uploaded.customs.sandrider.art = { kind: 'image', dataUrl: await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'red'; g.fillRect(8, 8, 48, 48); return c.toDataURL() }) }
await openDialog(uploaded)
await page.setViewportSize({ width: 390, height: 800 }); await shot('file-phone'); await page.setViewportSize({ width: 1440, height: 900 })
const [file] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Download the script file' }).click()])
await file.saveAs('.shots/for-tool.json')
await follow(await dialog.getByRole('link', { name: 'Open the Script Tool' }).getAttribute('href'), '.shots/for-tool.json', '.shots/official-file.pdf')
console.log('ok   by file, with an uploaded picture')
process.exit(0)
