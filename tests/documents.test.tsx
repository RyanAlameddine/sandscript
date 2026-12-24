import type { CustomCharacter, ScriptDoc } from '@shared/types'
import { describe, expect, it } from 'vitest'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { flow, type Block } from '@/output/doc-flow'
import { lineCount } from '@/output/doc-metrics'
import { layoutTokens } from '@/output/doc-tokens'
import { buildDocument, type DocumentKind } from '@/output/documents'
// @ts-expect-error plain JavaScript, shared with the browser test
import * as fixtures from './e2e/fixtures-sheet.mjs'

const { SMALL, FULL, HUGE } = fixtures as unknown as Record<string, ScriptDoc>
const KINDS: DocumentKind[] = ['almanac', 'tokens']
const pageCount = (html: string): number => html.split('<section class="page"').length - 1
const withCustom = (patch: Partial<CustomCharacter>, meta: Partial<ScriptDoc['meta']> = {}): ScriptDoc => {
  const c: CustomCharacter = { ...newCustomCharacter('minion'), id: 'x', name: 'Rider', ability: 'Rides.', firstNight: 5, otherNight: 5, ...patch }
  return { ...emptyDoc('Tester'), meta: { ...emptyDoc('Tester').meta, ...meta }, characterIds: ['washerwoman', 'imp', 'x'], customs: { x: c } }
}

describe('buildDocument', () => {
  it('escapes everything the user typed', () => {
    const evil = '</style><script>alert(1)</script><img src=x onerror=alert(1)>"\'&'
    const doc = withCustom(
      { name: evil, ability: evil, flavor: evil, firstNightReminder: evil, otherNightReminder: evil, reminders: [evil], jinxes: [{ id: 'imp', reason: evil }], art: { kind: 'url', urls: ['x" onerror="alert(1)'] } },
      { name: evil, author: evil, bootlegger: [evil], logo: 'javascript:alert(1)' }
    )
    for (const kind of KINDS) {
      const html = buildDocument(doc, kind, { pageSize: 'A4' })
      expect(html).not.toMatch(/<script|<img src=x|" onerror="|src="javascript/i)
      expect(html.match(/<\/style>/g)).toHaveLength(2)
    }
  })
  it('never prints private notes', () => {
    for (const kind of KINDS) for (const style of ['desert', 'parchment', 'plain'] as const) {
      expect(buildDocument(withCustom({ notes: 'SECRET-NOTE' }), kind, { pageSize: 'Letter', style })).not.toContain('SECRET-NOTE')
    }
  })
  it('sets the paper size and carries no scripts', () => {
    const a4 = buildDocument(SMALL, 'tokens', { pageSize: 'A4' })
    expect(a4).toMatch(/^<!doctype html>/)
    expect(a4).toContain('@page { size: 210mm 297mm; margin: 0; }')
    expect(a4).not.toContain('<script')
    expect(buildDocument(SMALL, 'tokens', { pageSize: 'Letter' })).toContain('@page { size: 8.5in 11in; margin: 0; }')
  })
  it('explains only homebrew in the almanac', () => {
    const html = buildDocument(FULL, 'almanac', { pageSize: 'A4' })
    expect(html).toContain('Face Dancer')
    expect(html).not.toContain('Philosopher')
  })
  it('survives an empty script', () => {
    for (const kind of KINDS) expect(pageCount(buildDocument(emptyDoc(), kind, { pageSize: 'A4' }))).toBeGreaterThan(0)
  })
})

describe('pagination', () => {
  it('keeps tokens on the paper', () => {
    for (const [page, w, h] of [['A4', 210, 297], ['Letter', 215.9, 279.4]] as const) {
      const sheets = layoutTokens(HUGE, page)
      expect(sheets.flatMap((s) => s.characters)).toHaveLength(HUGE.characterIds.length)
      for (const s of sheets) {
        for (const t of s.characters) { expect(t.x + 45).toBeLessThan(w - 5); expect(t.y + 45).toBeLessThan(h - 5) }
        for (const t of s.reminders) { expect(t.x + 25).toBeLessThan(w - 5); expect(t.y + 25).toBeLessThan(h - 5) }
      }
    }
  })
  it('splits blocks across pages and honours breaks', () => {
    const block = (key: string, h: number, rest: Partial<Block> = {}): Block => ({ key, h, render: () => null, ...rest })
    const split = (room: number): [Block, Block] | null => (room >= 20 ? [block('c1', 20), block('c2', 30)] : null)
    const pages = flow([block('a', 60), block('c', 50, { split }), block('d', 10, { breakBefore: true })], () => 100, 5)
    expect(pages.map((p) => p.blocks.map((b) => b.key))).toEqual([['a', 'c1'], ['c2'], ['d']])
  })
  it('counts lines, including words longer than the line', () => {
    expect(lineCount('one two', 'body', 10, 500)).toBe(1)
    expect(lineCount('one\ntwo', 'body', 10, 500)).toBe(2)
    expect(lineCount('x'.repeat(200), 'body', 10, 100)).toBeGreaterThan(8)
  })
})
