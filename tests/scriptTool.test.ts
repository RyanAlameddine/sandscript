import type { CustomCharacter, ScriptDoc } from '@shared/types'
import { gunzipSync, strFromU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { GLYPHS, glyphFile } from '@/studio/glyphs'
import { PUBLISHED_INKS } from '@/studio/inks'
import { MAX_ADDRESS, hasPictures, scriptToolUrl } from '@/output/script-tool'
// @ts-expect-error plain JavaScript, shared with the browser test
import * as fixtures from './e2e/fixtures-sheet.mjs'

const { FULL, SMALL } = fixtures as unknown as Record<string, ScriptDoc>
type Entry = string | (Partial<CustomCharacter> & { image?: string })
/** Reads the address the way the tool does. */
const read = (url: string): Entry[] => {
  const packed = decodeURIComponent(new URL(url).searchParams.get('script')!)
  return JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))))) as Entry[]
}
const image = (doc: ScriptDoc, id: string): string | undefined => {
  const c = read(scriptToolUrl(doc)!).find((x) => typeof x !== 'string' && x.id === id)
  return typeof c === 'object' ? c.image : undefined
}
const draw = (art: CustomCharacter['art']): ScriptDoc => ({ ...FULL, customs: { ...FULL.customs, sandrider: { ...FULL.customs.sandrider, art } } })

describe('hand-off to the official Script Tool', () => {
  it('carries the whole script, without private notes', () => {
    const [meta, ...characters] = read(scriptToolUrl(FULL)!)
    expect(meta).toMatchObject({ id: '_meta', name: 'The Spice Must Flow' })
    expect(characters.map((c) => (typeof c === 'string' ? c : c.id))).toEqual(FULL.characterIds)
    expect(JSON.stringify(characters)).not.toContain('PRIVATE-NOTE')
    expect(hasPictures(FULL)).toBe(true)
    expect(hasPictures(SMALL)).toBe(false)
  })
  it('points drawn icons at published files, and packs in any other colour', () => {
    expect(image(FULL, 'sandrider')).toMatch(/\/glyphs\/sun-1f65a8\.svg$/)
    expect(image(draw({ kind: 'glyph', glyph: 'sun', color: '#6d3f8f' }), 'sandrider')).toMatch(/\/glyphs\/sun-6d3f8f\.svg$/)
    expect(decodeURIComponent(image(draw({ kind: 'glyph', glyph: 'sun', color: '#123456' }), 'sandrider')!)).toMatch(/^data:image\/svg\+xml,<svg .*fill="#123456"/)
    expect(image(draw({ kind: 'url', urls: ['https://example.com/a.png'] }), 'sandrider')).toBe('https://example.com/a.png')
  })
  it('stays short enough for the tool with homebrew in every place, and gives up when it cannot', () => {
    const all = Array.from({ length: 25 }, (_, i): CustomCharacter => ({ ...FULL.customs.sandrider, id: `dune${i}`, name: `Dune ${i}`, ability: `${FULL.customs.sandrider.ability} ${i}`, art: { kind: 'glyph', glyph: GLYPHS[i].id } }))
    const doc = { ...FULL, characterIds: all.map((c) => c.id), customs: Object.fromEntries(all.map((c) => [c.id, c])) }
    expect(scriptToolUrl(doc)!.length).toBeLessThan(MAX_ADDRESS)
    const noise = Array.from({ length: 9000 }, (_, i) => String.fromCharCode(97 + ((i * i * 7919 + i * 31) % 9973) % 26)).join('')
    expect(scriptToolUrl({ ...doc, meta: { ...doc.meta, bootlegger: [noise, [...noise].map((c, i) => (i % 3 ? c : c.toUpperCase())).join('')] } })).toBeNull()
    expect(scriptToolUrl(draw({ kind: 'image', dataUrl: 'data:image/png;base64,AA' }))).toBeNull()
  })
  it('publishes icons that stand on their own', () => {
    for (const g of GLYPHS) expect(glyphFile(g, PUBLISHED_INKS[0])).not.toContain('currentColor')
  })
})
