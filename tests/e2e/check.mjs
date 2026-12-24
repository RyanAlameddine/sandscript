/** The script check updates by itself while editing. `--dist` runs it on the production build. */
import assert from 'node:assert/strict'
import { launch } from './launch.mjs'
const { page, store, shot, close, problems } = await launch('check', { dist: process.argv.includes('--dist') })
try {
  const text = 'You can not have a Choirboy without a King.'
  const search = page.locator('[data-search]')
  assert.equal(await page.getByText('Script check').count(), 0)
  await search.fill('Choirboy'); await search.press('Enter')
  await store((s) => s.getState().select(null))
  await page.locator('.build-check').getByText(text).waitFor()
  await search.fill('King'); await search.press('Enter')
  await store((s) => s.getState().select(null))
  await page.locator('.build-check').getByText(text).waitFor({ state: 'detached' })
  await store((s) => ['washerwoman', 'librarian', 'empath', 'fortuneteller', 'monk', 'slayer', 'mayor', 'saint', 'butler', 'godfather', 'baron', 'imp', 'pukka'].forEach((id) => s.getState().addCharacter(id)))
  await store((s) => s.getState().select(null))
  await page.locator('.build-check').scrollIntoViewIfNeeded(); await shot('dark')
  await store((s) => s.getState().setSettings({ theme: 'light' })); await shot('light')
  assert.deepEqual(problems, [])
  console.log('check: ok')
} catch (e) { await shot('failure'); console.error(e); process.exitCode = 1 } finally { await close() }
process.exit()
