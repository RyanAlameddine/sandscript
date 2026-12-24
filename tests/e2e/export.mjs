/** Drives the export dialog: real downloads, clipboard, share link round trip, and screenshots of its states. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { launch } from './launch.mjs'

const started = Date.now()
const { page, shot, store, close, problems } = await launch('export')
// The hosted icon in this test isn't real.
await page.route('https://example.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }))
const dialog = page.locator('dialog[open]')
const button = (name) => dialog.getByRole('button', { name, exact: true })
const open = async () => { await store((s) => s.getState().setExportOpen(true)); await dialog.waitFor(); await page.waitForTimeout(300) }
const shut = () => store((s) => s.getState().setExportOpen(false))
const downloadFrom = async (name) => {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 20_000 }), button(name).click()])
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) }
}
const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
/** Screenshots at both sizes in both themes. */
const shots = async (name) => {
  for (const [size, width, height] of [['wide', 1440, 900], ['phone', 390, 800]]) {
    await page.setViewportSize({ width, height })
    for (const theme of ['dark', 'light']) {
      await store((s, t) => s.getState().setSettings({ theme: t }), theme)
      await page.waitForTimeout(150)
      await shot(`${name}-${size}-${theme}`)
      const wide = await page.evaluate(() => { const b = document.querySelector('dialog[open] .dialog__body'); return b.scrollWidth - b.clientWidth })
      assert.ok(wide <= 0, `${name} ${size} scrolls sideways by ${wide}px`)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
}
const check = async (label, fn) => { await fn(); console.log('ok  ', label) }

try {
  await check('empty script', async () => { await open(); await dialog.getByText('nothing to export yet').waitFor(); await shot('empty'); await shut() })

  await store((s) => { for (const id of ['washerwoman', 'chef', 'empath', 'monk', 'butler', 'poisoner', 'imp']) s.getState().addCharacter(id); s.getState().setMeta({ name: 'Spice: harvest?', author: 'Tester' }) })
  await check('official script: JSON download, copy', async () => {
    await open()
    assert.equal(await dialog.getByRole('radio').count(), 0)
    assert.equal(await button('Almanac').count(), 0)
    await shots('official')
    const file = await downloadFrom('Download JSON')
    assert.equal(file.name, 'Spice harvest.json')
    const json = JSON.parse(file.bytes)
    assert.equal(json[0].name, 'Spice: harvest?')
    assert.deepEqual(json.slice(1), ['washerwoman', 'chef', 'empath', 'monk', 'butler', 'poisoner', 'imp'])
    await button('Copy JSON').click()
    await page.getByText('Script JSON copied.').waitFor()
    assert.deepEqual(JSON.parse(await clipboard()), json)
    await shut()
  })

  // One glyph, one uploaded picture (a red square), one hosted.
  await store((s) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64
    const g = canvas.getContext('2d'); g.fillStyle = 'red'; g.fillRect(0, 0, 64, 64)
    const base = { source: 'custom', id: '', team: 'townsfolk', ability: 'Each night, choose a dune.', firstNight: 12, otherNight: 12, firstNightReminder: 'Wake them.', otherNightReminder: 'Wake them.', reminders: [], setup: false, jinxes: [], notes: 'SECRET', updatedAt: 1 }
    const save = (patch) => s.getState().saveCustom({ ...base, ...patch }, { addToScript: true })
    save({ name: 'Sand Rider', art: { kind: 'glyph', glyph: 'sun' } })
    save({ name: 'Water Seller', art: { kind: 'image', dataUrl: canvas.toDataURL() } })
    save({ name: 'Far Scout', art: { kind: 'url', urls: ['https://example.com/scout.png'] } })
  })
  const images = (json) => Object.fromEntries(json.filter((c) => c.team).map((c) => [c.id, c.image]))
  const isPng = (bytes) => { assert.deepEqual([...bytes.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]); return Buffer.from(bytes).readUInt32BE(16) }

  await check('homebrew: icons left out by default', async () => {
    await open()
    await dialog.getByText('2 homebrew icons exist only in this browser').waitFor()
    await shots('homebrew')
    const file = await downloadFrom('Download JSON')
    assert.ok(!file.bytes.toString().includes('SECRET'))
    assert.deepEqual(images(JSON.parse(file.bytes)), { sandrider: undefined, waterseller: undefined, farscout: 'https://example.com/scout.png' })
  })
  await check('homebrew: icon pack and hosted addresses', async () => {
    await dialog.getByRole('radio', { name: /Host them myself/ }).check()
    await dialog.getByLabel('Public folder address').fill('example.com/icons')
    await dialog.getByText('Start with https://').waitFor()
    await dialog.getByLabel('Public folder address').fill('https://example.com/icons/')
    await dialog.getByText('https://example.com/icons/sandrider.png').waitFor()
    await shots('host')
    const pack = await downloadFrom('Download icon pack')
    const files = unzipSync(pack.bytes)
    assert.deepEqual(Object.keys(files).sort(), ['Spice harvest.json', 'sandrider.png', 'waterseller.png'])
    assert.equal(isPng(files['sandrider.png']), 512)
    assert.equal(isPng(files['waterseller.png']), 512)
    const expected = { sandrider: 'https://example.com/icons/sandrider.png', waterseller: 'https://example.com/icons/waterseller.png', farscout: 'https://example.com/scout.png' }
    assert.deepEqual(images(JSON.parse(strFromU8(files['Spice harvest.json']))), expected)
    assert.deepEqual(images(JSON.parse((await downloadFrom('Download JSON')).bytes)), expected)
    // The pictures have something in them: the uploaded one is red, the glyph is partly transparent.
    const pixels = await page.evaluate(async (urls) => Promise.all(urls.map(async (url) => {
      const img = new Image(); img.src = url; await img.decode()
      const c = document.createElement('canvas'); c.width = c.height = 512
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0)
      return [[...g.getImageData(256, 256, 1, 1).data], g.getImageData(0, 0, 512, 512).data.some((v, i) => i % 4 === 3 && v > 0)]
    })), ['waterseller.png', 'sandrider.png'].map((n) => `data:image/png;base64,${Buffer.from(files[n]).toString('base64')}`))
    assert.deepEqual(pixels[0][0], [255, 0, 0, 255])
    assert.ok(pixels[1][1], 'glyph icon is blank')
  })
  await check('homebrew: embedded pictures', async () => {
    await dialog.getByRole('radio', { name: /inside the JSON/ }).check()
    const got = images(JSON.parse((await downloadFrom('Download JSON')).bytes))
    for (const id of ['sandrider', 'waterseller']) assert.equal(isPng(Buffer.from(got[id].split(',')[1], 'base64')), 256)
  })
  await check('share link round trip', async () => {
    await button('Copy link').click()
    await page.getByText('Share link copied.').waitFor()
    const url = await clipboard()
    assert.ok(url.startsWith(page.url().split('#')[0] + '#s='))
    const back = await page.evaluate(async (hash) => (await import('/src/output/share.ts')).readShareLink(hash), new URL(url).hash)
    const doc = await store((s) => s.getState().doc)
    assert.deepEqual(back.characterIds, doc.characterIds)
    assert.equal(back.meta.name, doc.meta.name)
    assert.deepEqual(back.customs.sandrider.art, { kind: 'glyph', glyph: 'sun' })
    assert.equal(back.customs.waterseller.art.kind, 'none')
    assert.equal(back.customs.sandrider.notes, '')
  })
  await check('copying blocked: the link is shown instead', async () => {
    await page.evaluate(() => { window.realWrite = navigator.clipboard.writeText; navigator.clipboard.writeText = () => Promise.reject(new Error('no')) })
    await button('Copy link').click()
    assert.match(await dialog.getByLabel(/This browser blocked copying/).inputValue(), /#s=/)
    await shot('manual-link')
    await page.evaluate(() => { navigator.clipboard.writeText = window.realWrite })
  })
  await check('official PDFs and the sheet picture', async () => {
    const sheet = await downloadFrom('Script sheet')
    assert.equal(sheet.name, 'Spice harvest.pdf')
    const night = await downloadFrom('Night order')
    assert.equal(night.name, 'Spice harvest night order.pdf')
    for (const file of [sheet, night]) assert.equal(Buffer.from(file.bytes).subarray(0, 5).toString(), '%PDF-')
    const files = unzipSync((await downloadFrom('Download PNG')).bytes)
    assert.deepEqual(Object.keys(files), ['Spice harvest 1.png', 'Spice harvest 2.png'])
  })
  await check('print buttons run without an error', async () => {
    for (const name of ['Almanac', 'Tokens']) {
      await button(name).click()
      await button(name).and(page.locator(':enabled')).waitFor({ timeout: 20_000 })
    }
    assert.equal(await store((s) => s.getState().toasts.filter((t) => t.tone === 'error').length), 0)
  })
  await check('project file', async () => {
    await page.evaluate(() => { window.showSaveFilePicker = undefined })
    const file = await downloadFrom('Save project')
    assert.equal(file.name, 'Spice harvest.sandscript')
    assert.equal(JSON.parse(file.bytes).customs.sandrider.notes, 'SECRET')
    await shut()
  })

  await store((s) => {
    const { customs } = s.getState().doc
    s.getState().saveCustom({ ...customs.sandrider, ability: 'x'.repeat(260) }, { previousId: 'sandrider' })
    s.getState().saveCustom({ ...customs.farscout, name: '' }, { previousId: 'farscout' })
  })
  await check('errors block only the JSON, and open the character', async () => {
    await open()
    await shots('errors')
    assert.ok(await button('Download JSON').isDisabled())
    assert.ok(await button('Copy JSON').isDisabled())
    assert.equal(await dialog.getByRole('radio').count(), 0)
    assert.ok(await button('Tokens').isEnabled())
    await button('Edit Sand Rider').click()
    assert.equal(await store((s) => s.getState().studio.original.id), 'sandrider')
    assert.equal(await store((s) => s.getState().exportOpen), false)
    await store((s) => s.getState().closeStudio())
  })
  assert.deepEqual(problems, [])
  console.log(`done in ${Math.round((Date.now() - started) / 1000)}s`)
} catch (e) {
  console.error(e)
  await shot('failed')
  process.exitCode = 1
}
await close()
process.exit()
