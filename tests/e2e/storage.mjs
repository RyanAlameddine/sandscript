/** Work must survive the browser closing or blocking its database, and the app must be honest when nothing can be stored. */
import assert from 'node:assert/strict'
import { launch } from './launch.mjs'
const { page, context, store, shot, close } = await launch('storage')
const add = (id) => store((s, id) => s.getState().addCharacter(id), id)
const ids = () => store((s) => s.getState().doc.characterIds)
const errors = () => store((s) => s.getState().toasts.filter((t) => t.tone === 'error').map((t) => t.message))
const reload = async (p = page) => { await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('.app') }
let failures = 0
const test = async (name, run) => { try { await run(); console.log('ok  ', name) } catch (e) { failures++; console.log('FAIL', name, '-', e.message.split('\n')[0]) } }

await test('recovers after the browser drops the database', async () => {
  await add('imp'); await page.waitForTimeout(700)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Storage.clearDataForOrigin', { origin: new URL(page.url()).origin, storageTypes: 'indexeddb' })
  await add('empath'); await page.waitForTimeout(700)
  assert.deepEqual(await errors(), [])
  await reload(); assert.deepEqual(await ids(), ['imp', 'empath'])
})
await test('falls back when the database is blocked', async () => {
  const p = await context.newPage()
  await p.addInitScript(() => { IDBFactory.prototype.open = () => { throw new DOMException('denied', 'SecurityError') } })
  await p.goto(page.url()); await p.waitForSelector('.app')
  await p.evaluate(() => { window.__store.getState().clearScript(); window.__store.getState().addCharacter('monk') })
  await p.waitForTimeout(700)
  assert.deepEqual(await p.evaluate(() => window.__store.getState().toasts.map((t) => t.message)), [])
  await reload(p); assert.deepEqual(await p.evaluate(() => window.__store.getState().doc.characterIds), ['monk'])
  await p.close()
})
await test('the newer fallback copy wins once the database works again', async () => { await reload(); assert.deepEqual(await ids(), ['monk']) })
await test('says so when nothing can be stored, and recovers', async () => {
  await page.evaluate(() => {
    window.__put = IDBObjectStore.prototype.put; window.__set = Storage.prototype.setItem
    IDBObjectStore.prototype.put = Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
  })
  await add('virgin'); await page.waitForTimeout(700)
  assert.equal((await errors()).length, 1); assert.match((await errors())[0], /full/i)
  await page.getByText('Not saved', { exact: true }).waitFor({ timeout: 2000 }); await shot('blocked')
  await page.evaluate(() => { IDBObjectStore.prototype.put = window.__put; Storage.prototype.setItem = window.__set })
  await add('saint'); await page.getByText('Kept in this browser').waitFor({ timeout: 3000 })
  await reload(); assert.deepEqual(await ids(), ['monk', 'virgin', 'saint'])
})
await close(); console.log(failures ? `storage: ${failures} failed` : 'storage: ok'); process.exit(failures ? 1 : 0)
