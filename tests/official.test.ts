import type { ScriptDoc } from '@shared/types'
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OFFICIAL } from '@/lib/data'
import { emptyDoc } from '@/lib/doc'
import { officialIcons, toolOptions } from '@/output/official'
// @ts-expect-error plain JavaScript, shared with the browser test
import * as fixtures from './e2e/fixtures-sheet.mjs'

const { FULL } = fixtures as unknown as Record<string, ScriptDoc>
const pages = (kind: 'player' | 'storyteller' | 'night' | 'all'): unknown => (toolOptions(kind, 'A4') as { page: { export: unknown } }).page.export

describe('official PDF', () => {
  it('shows each official sheet by itself, and all of them in the PDF', () => {
    expect(pages('player')).toEqual({ playerSheet: true, stSheet: false, nightSheet: false })
    expect(pages('storyteller')).toEqual({ playerSheet: false, stSheet: true, nightSheet: false })
    expect(pages('night')).toEqual({ playerSheet: false, stSheet: false, nightSheet: true })
    expect(pages('all')).toEqual({ playerSheet: true, stSheet: true, nightSheet: true })
    expect(toolOptions('player', 'Letter')).toMatchObject({ page: { size: 'us-letter' } })
  })
  it('uses the tool\'s own look unless asked for ours', () => {
    expect(toolOptions('all', 'A4')).toMatchObject({ selectedTheme: 'std' })
    expect(toolOptions('all', 'A4', 'fancy')).toMatchObject({ selectedTheme: 'fancy-sandscript', theme: { sandscript: { art: 'brewing' } } })
    expect(toolOptions('all', 'A4', 'dune')).toMatchObject({ selectedTheme: 'fancy-sandscript', theme: { sandscript: { art: 'arrakis' } } })
  })
  it('knows where every official icon is, on the site and for the layouts', () => {
    const icons = officialIcons({ ...emptyDoc(), characterIds: OFFICIAL.map((c) => c.id) })
    expect(icons).toHaveLength(OFFICIAL.length)
    for (const [path] of icons) expect(existsSync(`vendor/botc-release/resources/characters${path.replace('/icons', '')}`), path).toBe(true)
  })
  it('brings the characters the layouts add by themselves, and no homebrew', () => {
    const files = officialIcons(FULL).map(([, file]) => file)
    expect(files).toEqual(expect.arrayContaining(['icons/djinn.webp', 'icons/bootlegger.webp', 'icons/imp_e.webp']))
    expect(files.join()).not.toContain('sandrider')
  })
})
