/** Invents a character from scratch, the way a person would, then edits, undoes, exports and imports it. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch } from './launch.mjs'

const { page, shot, store, close, problems } = await launch('studio')
const doc = () => store((s) => s.getState().doc)
const form = page.locator('.studio-form')
const saveButton = page.locator('[data-save]')
const field = (label) => form.getByLabel(label, { exact: true })
const closed = () => page.waitForSelector('.studio', { state: 'detached' })

await store((s) => ['chef', 'empath', 'poisoner', 'imp'].forEach((id) => s.getState().addCharacter(id)))
await page.getByRole('button', { name: 'My characters' }).click()

// Nothing yet: start from a symbol, then leave without a warning because nothing was typed.
await page.click('[data-starter=worm]')
await page.waitForSelector('.studio')
await page.keyboard.press('Escape')
await closed()

// Create.
await page.getByRole('button', { name: 'New character' }).click()
assert.equal(await page.evaluate(() => document.activeElement?.closest('[data-field]')?.dataset.field), 'name', 'the name has focus')
await saveButton.click()
assert.ok(await form.getByText('Needs a name.').isVisible(), 'saving without a name says so')
await field('Name').fill('Sandrider')
assert.equal(await saveButton.textContent(), 'Save as draft')
await form.getByRole('radio', { name: 'Minion' }).check()
await field('Ability').fill('Each night*, choose a player: they ride. [+1 Outsider]')
await form.getByRole('button', { name: 'Turn this on' }).click()
await form.getByLabel('Search symbols').fill('sandworm')
await page.click('[data-glyph=worm]')
await form.getByRole('button', { name: 'Rust' }).click()

// Waking, chosen by character rather than number.
await form.getByText('Wakes on other nights').click()
const other = page.locator('[data-night=otherNight]')
await other.getByRole('combobox', { name: 'Wakes after' }).click()
await page.keyboard.type('impo')
await page.keyboard.press('Escape')
assert.ok(await page.locator('.studio').isVisible(), 'Esc closes the list, not the studio')
await other.getByRole('combobox', { name: 'Wakes after' }).click()
await page.keyboard.type('poisoner')
await page.keyboard.press('Enter')
assert.match(await other.textContent(), /after Poisoner, before Imp/)
await field('Other nights instructions').fill('They choose a player.')
await other.getByRole('button', { name: 'Reminder token' }).click()
await other.getByLabel('Insert an info token').selectOption('YOU ARE')
assert.equal(await field('Other nights instructions').inputValue(), 'They choose a player. :reminder: *YOU ARE*')

// A reminder typed but not added still counts when saving with the keyboard.
await field('Tokens the Storyteller can place').fill('Riding')
await shot('create')
await page.keyboard.press('Control+s')
await closed()
let d = await doc()
let c = d.customs.sandrider
assert.ok(d.characterIds.includes('sandrider'))
assert.deepEqual([c.team, c.setup, c.art, c.reminders], ['minion', true, { kind: 'glyph', glyph: 'worm', color: '#b0500f' }, ['Riding']])
assert.equal(c.firstNight, 0)
assert.ok(c.otherNight % 1 === 0.5)

// Reopen, rename, get warned, keep editing, save, undo.
await page.getByRole('button', { name: 'Edit Sandrider' }).click()
await field('Name').fill('Wormrider')
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Keep editing' }).click()
await saveButton.click()
await closed()
d = await doc()
assert.equal(d.customs.sandrider.name, 'Wormrider', 'the id survives a rename')
assert.equal(d.characterIds.filter((x) => x === 'sandrider').length, 1)
await page.keyboard.press('Control+z')
assert.equal((await doc()).customs.sandrider.name, 'Sandrider')
await page.keyboard.press('Control+y')

// A name is enough for a draft; "create another" starts clean.
await page.getByRole('button', { name: 'New character' }).click()
await field('Name').fill('Mourner')
await page.getByRole('button', { name: 'Save and create another' }).click()
await page.waitForFunction(() => document.querySelector('[data-field=name] input')?.value === '')
await page.keyboard.press('Escape')
await closed()
assert.equal((await doc()).customs.mourner.ability, '')

// Dropping a picture anywhere in the studio puts it on the token.
await page.getByRole('button', { name: 'Edit Mourner' }).click()
await page.evaluate(async () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 20 })
  canvas.getContext('2d').fillRect(0, 0, 40, 20)
  const blob = await new Promise((r) => canvas.toBlob(r))
  const data = new DataTransfer()
  data.items.add(new File([blob], 'a.png', { type: 'image/png' }))
  document.querySelector('.studio-form').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }))
})
await page.waitForSelector('.studio-preview__token img[src^="data:image/png"]')
await saveButton.click()
await closed()

// Export all, delete everything, import it back into the library only.
const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export all' }).click()])
const path = await file.path()
const json = JSON.parse(readFileSync(path, 'utf8'))
assert.deepEqual(json.slice(1).map((x) => x.id).sort(), ['mourner', 'sandrider'])
assert.ok(json.slice(1).every((x) => String(x.image).startsWith('data:image/png')))
await page.getByRole('button', { name: 'Delete Wormrider' }).click()
await page.getByRole('button', { name: 'Delete Mourner' }).click()
await page.getByRole('heading', { name: 'Invent your first character' }).waitFor()
await page.evaluate(() => { delete Window.prototype.showOpenFilePicker; window.showOpenFilePicker = undefined })
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Import from a file' }).click()])
await chooser.setFiles({ name: 'mine.json', mimeType: 'application/json', buffer: readFileSync(path) })
await page.waitForSelector('[data-id=sandrider]')
d = await doc()
assert.deepEqual(d.characterIds, ['chef', 'empath', 'poisoner', 'imp'], 'importing leaves the script alone')
assert.equal((await store((s) => s.getState().library)).sandrider.otherNight, c.otherNight)
await page.locator('[data-id=sandrider]').getByRole('button', { name: 'Add to script' }).click()
assert.ok((await doc()).characterIds.includes('sandrider'))
await shot('gallery')

assert.deepEqual(problems, [])
console.log('studio: ok')
await close()
process.exit(0)
