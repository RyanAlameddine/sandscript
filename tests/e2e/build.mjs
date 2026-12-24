/** Drives the Build screen as a person would. */
import assert from 'node:assert/strict'
import { launch } from './launch.mjs'

const { page, shot, close, store, problems } = await launch('build')
const ids = () => store((s) => s.getState().doc.characterIds)
const rows = (team) => page.locator(`.build-row[data-team=${team}]`).evaluateAll((els) => els.map((e) => e.dataset.id))
const item = (id) => page.locator(`.build-item[data-char="${id}"]`)
const row = (id) => page.locator(`.build-row[data-id="${id}"]`)
const until = async (read, expected, label) => {
  let got
  for (let i = 0; i < 40; i++) {
    got = await read()
    try { assert.deepEqual(got, expected); console.log('ok', label); return } catch { await page.waitForTimeout(50) }
  }
  assert.deepEqual(got, expected, label)
}
const drag = async (from, to, position) => {
  const a = await from.boundingBox()
  const b = await to.boundingBox()
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 3 })
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * position, { steps: 12 })
  await page.waitForTimeout(80)
}
const text = (selector) => () => page.locator(selector).innerText()

try {
  // Search
  await page.getByRole('button', { name: 'Find characters' }).click()
  const search = page.locator('[data-search]')
  await until(() => search.evaluate((e) => e === document.activeElement), true, 'empty state leads to search')
  await search.pressSequentially('chef')
  await search.press('Enter')
  await until(ids, ['chef'], 'Enter adds the top hit')
  await search.pressSequentially('fang gu')
  await search.press('Enter')
  await until(ids, ['chef', 'fanggu'], 'typing again replaces the query')
  await search.press('Enter')
  await until(ids, ['chef', 'fanggu'], 'Enter never removes')
  await search.fill("can't die")
  await until(() => item('sailor').isVisible(), true, 'search reads abilities')
  await search.fill('zzqq')
  await until(text('.build-none p'), 'Nothing matches “zzqq”.', 'no results')
  await search.press('Escape')

  // Hover shows the ability; click adds and removes
  await item('empath').hover()
  await until(() => page.locator('.build-peek').innerText().then((t) => t.includes('alive neighbors') || t.includes('alive neighbours')), true, 'hover shows the ability')
  await item('empath').locator('.build-item__main').click()
  await until(ids, ['chef', 'fanggu', 'empath'], 'click adds')
  await until(() => item('empath').locator('.build-item__main').getAttribute('aria-pressed'), 'true', 'marked as on the script')
  await until(text('.build-inspector h2'), 'Empath', 'inspector follows')
  await item('empath').locator('.build-item__main').click()
  await until(ids, ['chef', 'fanggu'], 'click removes')
  await item('monk').hover()
  await item('monk').locator('.build-item__info').click()
  await until(text('.build-inspector h2'), 'Monk', 'inspects without adding')
  await until(ids, ['chef', 'fanggu'], 'inspecting adds nothing')
  await page.getByRole('button', { name: 'Add to script' }).click()
  await until(() => rows('townsfolk'), ['chef', 'monk'], 'adds from the inspector')

  // Keyboard in the library
  await item('chef').locator('.build-item__main').focus()
  await page.keyboard.press('ArrowRight')
  const reached = await page.evaluate(() => document.activeElement.closest('.build-item').dataset.char)
  await page.keyboard.press('Enter')
  await until(() => rows('townsfolk'), ['chef', 'monk', reached], 'arrows and Enter add')

  // Filters
  await page.locator('.build-filters button[data-team=demon]').click()
  await page.getByLabel('Edition').selectOption('tb')
  await until(() => page.locator('.build-item').count(), 1, 'filters combine')
  await until(text('.build-library__foot'), 'New demon', 'new character follows the filter')
  await page.getByLabel('Edition').selectOption('')
  await page.locator('.build-filters button[data-team=demon]').click()

  // Drag from the library, between two rows
  await search.fill('oracle')
  await until(() => page.locator('.build-item').first().getAttribute('data-char'), 'oracle', 'finds the Oracle')
  await drag(item('oracle').locator('.build-item__main'), row('monk'), 0.2)
  await until(() => row('monk').getAttribute('data-drop'), 'before', 'shows where it lands')
  await shot('dragging')
  await page.mouse.up()
  await until(() => rows('townsfolk'), ['chef', 'oracle', 'monk', reached], 'drops where shown')
  await search.fill('baron')
  await until(() => page.locator('.build-item').first().getAttribute('data-char'), 'baron', 'finds the Baron')
  await drag(item('baron').locator('.build-item__main'), row('chef'), 0.5)
  await page.mouse.up()
  await until(() => rows('minion'), ['baron'], 'lands in its own team')
  await search.fill('')

  // Reorder by drag, keyboard, and undo
  await drag(row('chef'), row('monk'), 0.7)
  await page.mouse.up()
  await until(() => rows('townsfolk'), ['oracle', 'monk', 'chef', reached], 'reorders by drag')
  await page.keyboard.press('Control+z')
  await until(() => rows('townsfolk'), ['chef', 'oracle', 'monk', reached], 'undoes a reorder')
  await page.waitForTimeout(250)
  await row('chef').locator('.build-row__grip').focus()
  for (const key of ['Space', 'ArrowDown', 'ArrowDown', 'Space']) { await page.keyboard.press(key); await page.waitForTimeout(120) }
  await until(() => rows('townsfolk'), ['oracle', 'monk', 'chef', reached], 'reorders by keyboard')
  await page.waitForTimeout(250)
  await page.keyboard.press('Space'); await page.waitForTimeout(120)
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(120)
  await page.keyboard.press('Escape')
  await until(() => rows('townsfolk'), ['oracle', 'monk', 'chef', reached], 'Escape puts it back')

  // Remove
  await row('monk').hover()
  await row('monk').getByRole('button', { name: 'Remove Monk' }).click()
  await until(() => rows('townsfolk'), ['oracle', 'chef', reached], 'removes a character')
  await row('oracle').locator('.build-row__main').focus()
  await page.keyboard.press('Delete')
  await until(() => rows('townsfolk'), ['chef', reached], 'Delete removes')
  await until(() => page.evaluate(() => document.activeElement.closest('.build-row')?.dataset.id), 'chef', 'focus moves to the next row')

  // Clear and undo, sort
  const before = await ids()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await until(ids, [], 'clears')
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click()
  await until(ids, before, 'toast undoes the clear')
  await store((s) => ['imp', 'washerwoman', 'spy', 'magician'].forEach((id) => s.getState().addCharacter(id)))
  await page.getByRole('button', { name: 'Sort', exact: true }).click()
  await until(async () => (await rows('townsfolk'))[0], 'chef', 'sorts')

  // One-click fix and jinxes
  await store((s) => s.getState().select(null))
  await page.getByRole('button', { name: 'Add the Djinn' }).click()
  await until(async () => (await ids()).includes('djinn'), true, 'adds the Djinn')
  await until(() => page.getByRole('button', { name: 'Add the Djinn' }).count(), 0, 'and the suggestion goes away')

  // Script details
  await page.getByRole('button', { name: 'Script details' }).click()
  await page.getByLabel('Author').fill('Irulan')
  await page.getByRole('button', { name: 'Add a rule' }).click()
  await page.getByRole('textbox', { name: 'Rule 1' }).fill('No water may be shared.')
  await page.getByLabel('Almanac link').fill('nope')
  await until(() => page.locator('.field__error').innerText(), 'Use a web address that starts with https://', 'explains a bad link')
  await page.getByLabel('Almanac link').fill('')
  await page.getByRole('button', { name: 'Done' }).click()
  await until(() => store((s) => { const m = s.getState().doc.meta; return [m.author, m.bootlegger] }), ['Irulan', ['No water may be shared.']], 'script details')

  // Typing speed with everything on screen
  await search.fill('')
  const slowest = await page.evaluate(async () => {
    const input = document.querySelector('[data-search]')
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    let worst = 0
    for (const v of ['t', 'th', 'the', 'the ', 'the d', 'the', '']) {
      const t = performance.now()
      set.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
      worst = Math.max(worst, performance.now() - t)
    }
    return worst
  })
  console.log('slowest keystroke to paint', Math.round(slowest), 'ms (dev build)')

  // Small screen
  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await search.fill('saint')
  await item('saint').locator('.build-item__main').click()
  await until(async () => (await ids()).includes('saint'), true, 'adds on a phone')
  await until(() => page.locator('.build-drawer').count(), 0, 'without covering the list')
  await item('saint').locator('.build-item__info').click()
  await until(text('.build-drawer h2'), 'Saint', 'details open as a sheet')
  await page.keyboard.press('Escape')
  await until(() => page.locator('.build-drawer').count(), 0, 'Escape closes it')
  await page.getByRole('button', { name: /^Script \(/ }).click()
  await until(() => row('saint').isVisible(), true, 'switches to the script')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll')

  assert.deepEqual(problems, [], 'no console errors')
  console.log('build: all passed')
} catch (e) {
  await shot('failure').catch(() => {})
  console.error(e)
  process.exitCode = 1
}
await close()
process.exit()
