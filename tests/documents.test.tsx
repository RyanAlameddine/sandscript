import type { CustomCharacter, PageSize, ScriptDoc } from '@shared/types'
import { describe, expect, it } from 'vitest'
import { OFFICIAL } from '@/lib/data'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { flow, type Block } from '@/output/doc-flow'
import { lineCount } from '@/output/doc-metrics'
import { layoutNight } from '@/output/doc-night'
import { layoutSheet } from '@/output/doc-sheet'
import { layoutTokens } from '@/output/doc-tokens'
import { buildDocument, type DocumentKind } from '@/output/documents'
// @ts-expect-error plain JavaScript, shared with the browser test
import * as fixtures from './e2e/fixtures-sheet.mjs'

const { SMALL, FULL, EXTRAS, HUGE } = fixtures as unknown as Record<string, ScriptDoc>
const KINDS: DocumentKind[] = ['sheet', 'night', 'almanac', 'tokens']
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
    const a4 = buildDocument(SMALL, 'sheet', { pageSize: 'A4' })
    expect(a4).toMatch(/^<!doctype html>/)
    expect(a4).toContain('@page { size: 210mm 297mm; margin: 0; }')
    expect(a4).not.toContain('<script')
    expect(buildDocument(SMALL, 'sheet', { pageSize: 'Letter' })).toContain('@page { size: 8.5in 11in; margin: 0; }')
  })
  it('prints every character once, with travellers, jinxes and homebrew rules', () => {
    const html = buildDocument(EXTRAS, 'sheet', { pageSize: 'A4' })
    for (const id of EXTRAS.characterIds) expect(html.split(`data-character="${id}"`), id).toHaveLength(2)
    expect(html).toContain('Homebrew rules')
    expect(html).toContain('Reverend Mother and Imp:')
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
  const size = (doc: ScriptDoc, page: PageSize): { pages: number; b: number; ok: boolean } => {
    const { s, pages } = layoutSheet(doc, page, 'desert')
    return { pages: pages.length, b: s.b, ok: pages.every((p) => p.left >= 0) }
  }
  it.each(['A4', 'Letter'] as const)('fits a full script on one %s page in readable type', (page) => {
    expect(size(SMALL, page)).toMatchObject({ pages: 1, ok: true })
    const full = size(FULL, page)
    expect(full).toMatchObject({ pages: 1, ok: true })
    expect(full.b).toBeGreaterThanOrEqual(7.5)
  })
  it('flows forty characters onto a second page without losing or repeating any', () => {
    expect(size(HUGE, 'Letter')).toMatchObject({ pages: 2, ok: true })
    const html = buildDocument(HUGE, 'sheet', { pageSize: 'Letter' })
    for (const id of HUGE.characterIds) expect(html.split(`data-character="${id}"`), id).toHaveLength(2)
  })
  it('copes with every official character at once', () => {
    const all = { ...emptyDoc(), characterIds: OFFICIAL.map((c) => c.id) }
    const { pages } = layoutSheet(all, 'A4', 'plain')
    expect(pages.length).toBeGreaterThan(3)
    expect(pages.every((p) => p.left >= 0)).toBe(true)
    expect(layoutNight(all, 'otherNight', 'A4', 'desert').pages.every((p) => p.left >= 0)).toBe(true)
  })
  it('shrinks the type rather than cutting off an enormous ability', () => {
    const { pages } = layoutSheet(withCustom({ ability: 'The worm turns beneath the sand. '.repeat(300) }), 'A4', 'desert')
    expect(pages.every((p) => p.left >= 0)).toBe(true)
  })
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
