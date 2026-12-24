import type { ScriptDoc } from '@shared/types'
import { deflateSync, strToU8 } from 'fflate'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { createShareLink, readShareLink } from '@/output/share'

const custom = (id: string, patch = {}) => ({ ...newCustomCharacter(), id, name: id, ability: `Ability of ${id}.`, ...patch })
const pack = (text: string): string => `#s=${Buffer.from(deflateSync(strToU8(text))).toString('base64url')}`
const hashOf = (url: string): string => new URL(url).hash

const doc: ScriptDoc = {
  ...emptyDoc('Tëster 沙'), characterIds: ['imp', 'a', 'b', 'c'], otherNight: ['dusk', 'a', 'imp', 'dawn'],
  customs: {
    a: custom('a', { team: 'demon', otherNight: 3.5, notes: 'SECRET', reminders: ['Dead'], setup: true, art: { kind: 'glyph', glyph: 'sun', color: '#112233' }, jinxes: [{ id: 'imp', reason: 'R' }] }),
    b: custom('b', { art: { kind: 'url', urls: ['https://example.com/b.png'] } }),
    c: custom('c', { art: { kind: 'image', dataUrl: 'data:image/png;base64,PICTURE' } }),
    benched: custom('benched')
  }
}

beforeEach(() => { vi.stubGlobal('location', { href: 'https://me.github.io/sandscript/?x=1#old' }) })

describe('share links', () => {
  it('round-trip the script, without notes, benched homebrew or uploaded pictures', () => {
    const { url, warnings } = createShareLink(doc)
    expect(url.startsWith('https://me.github.io/sandscript/?x=1#s=')).toBe(true)
    expect(url.split('#s=')[1]).toMatch(/^[\w-]+$/)
    expect(warnings).toHaveLength(1)
    const back = readShareLink(hashOf(url))!
    const when = expect.any(Number)
    expect(back).toEqual({ ...doc, customs: {
      a: { ...doc.customs.a, notes: '', updatedAt: when }, b: { ...doc.customs.b, updatedAt: when }, c: { ...doc.customs.c, art: { kind: 'none' }, updatedAt: when }
    } })
  })
  it('ignore other fragments', () => {
    expect(readShareLink('')).toBeNull()
    expect(readShareLink('#about')).toBeNull()
  })
  it('warn when the link is very long', () => {
    const customs = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`x${i}`, custom(`x${i}`, { ability: Array.from({ length: 24 }, (_, k) => Math.sin(i * 99 + k).toString(36).slice(3, 12)).join(' ') })]))
    const { warnings } = createShareLink({ ...emptyDoc(), characterIds: Object.keys(customs), customs })
    expect(warnings.join()).toContain('characters long')
  })
  it('refuse damaged links readably', () => {
    const good = hashOf(createShareLink(doc).url)
    for (const bad of ['#s=', '#s=%%%', '#s=AAAA', good.slice(0, -20), good.slice(0, 30), pack('{'), pack('[]'), pack('{"meta":{}}')]) {
      expect(() => readShareLink(bad), bad).toThrow('damaged or incomplete')
    }
  })
  it('refuse a decompression bomb without unpacking it', () => {
    const bomb = pack(`{"meta":{"name":"${'a'.repeat(60_000_000)}"},"characterIds":[]}`)
    const start = performance.now()
    expect(() => readShareLink(bomb)).toThrow('damaged')
    expect(performance.now() - start).toBeLessThan(500)
  }, 60_000) // Building the 60 MB sample is slow on a busy machine; reading it is not.
  it('strip anything but web addresses, and prototype tricks', () => {
    const back = readShareLink(pack(`{"meta":{"name":"x","logo":"data:image/png;base64,AA","almanac":"javascript:alert(1)","extra":1},"characterIds":["imp","constructor","__proto__","a"],
      "customs":{"a":{"name":"<img onerror=1>","notes":"n","weird":1,"art":{"kind":"image","dataUrl":"data:image/png;base64,AA"}},"__proto__":{"name":"p","art":{"kind":"url","urls":["javascript:1"]}}}}`))!
    expect(back.meta.logo).toBeUndefined()
    expect(back.meta.almanac).toBeUndefined()
    expect(back.meta).not.toHaveProperty('extra')
    expect(back.customs.a).not.toHaveProperty('weird')
    expect(back.customs.a.art).toEqual({ kind: 'none' })
    expect(back.customs.proto.art).toEqual({ kind: 'none' })
    expect(back.characterIds).toEqual(['imp', 'proto', 'a'])
  })
})
