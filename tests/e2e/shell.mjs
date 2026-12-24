/** Share links at start-up, unsaved-work prompt, reload, and "My characters" across two tabs. */
import assert from 'node:assert/strict'
import { launch } from './launch.mjs'
const { page, context, store, shot, close, problems } = await launch('shell')
try {
  await store((s) => ['washerwoman', 'empath', 'imp'].forEach((id) => s.getState().addCharacter(id)))
  const url = await page.evaluate(async () => (await import('/src/output/share.ts')).createShareLink(window.__store.getState().doc).url)
  assert.match(url, /#s=/)

  // Existing work: asked first, then replaced; the hash is cleared.
  await store((s) => s.getState().addCharacter('poisoner'))
  await page.evaluate((u) => { location.href = u }, url)
  await page.getByRole('button', { name: "Don't save" }).click()
  assert.deepEqual(await store((s) => s.getState().doc.characterIds), ['washerwoman', 'empath', 'imp'])
  assert.equal(await page.evaluate(() => location.hash), '')

  // A damaged link says so and leaves the script alone.
  await page.evaluate(() => { location.hash = '#s=broken' })
  await page.waitForSelector('.toast[data-tone=error]')
  assert.equal((await store((s) => s.getState().doc.characterIds)).length, 3)

  // Two tabs share homebrew in both directions, including deletion.
  const other = await context.newPage()
  await other.goto(page.url()); await other.waitForSelector('.app')
  const names = (p) => p.evaluate(() => Object.keys(window.__store.getState().library).sort())
  const make = (p, name) => p.evaluate((n) => { const s = window.__store.getState(); s.openStudio(); s.saveCustom({ ...window.__store.getState().studio.draft, name: n, ability: 'x' }, {}); s.closeStudio() }, name)
  await make(page, 'Alpha'); await other.waitForFunction(() => window.__store.getState().library.alpha)
  await make(other, 'Beta'); await page.waitForFunction(() => window.__store.getState().library.beta)
  assert.deepEqual(await names(page), ['alpha', 'beta'])
  await page.evaluate(() => window.__store.getState().deleteCustom('beta'))
  await other.waitForFunction(() => !window.__store.getState().library.beta)
  await page.waitForTimeout(600); await page.reload(); await page.waitForSelector('.app')
  assert.deepEqual(await names(page), ['alpha'])
  await shot('end')
  assert.deepEqual(problems, [])
  console.log('shell: ok')
} finally { await close() }
process.exit(0)
