import { launch } from './launch.mjs'
const { page, shot, close, store } = await launch('smoke')
await store((s) => ['washerwoman', 'imp'].forEach((id) => s.getState().addCharacter(id)))
await page.waitForTimeout(600)
await page.reload(); await page.waitForSelector('.app')
console.log('restored:', await store((s) => s.getState().doc.characterIds))
await shot('start')
await close()
process.exit(0)
