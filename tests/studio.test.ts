import schema from '@official/script-schema.json'
import type { CustomCharacter } from '@shared/types'
import Ajv from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NIGHT_SHEET, OFFICIAL } from '@/lib/data'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { fromScriptJson } from '@/lib/scriptJson'
import { GLYPHS } from '@/studio/glyphs'
import { allHomebrew, charactersToJson, defaultWake, fieldProblems, insertCustomToken, insertPiece, isChanged, matches, mergeImported, parseSpecial, seedWaking, wakeAfter, wakeChoices, wakeNeighbours, wokenBefore } from '@/studio/logic'
import { NAME_ARC, NAME_SPACING, layoutAbility, nameSize, textWidth } from '@/studio/tokenLayout'
import { Token } from '@/ui/Token'

const make = (id: string, patch: Partial<CustomCharacter> = {}): CustomCharacter => ({ ...newCustomCharacter(), id, name: id, ability: `Ability of ${id}.`, ...patch })
const lib = (...cs: CustomCharacter[]): Record<string, CustomCharacter> => Object.fromEntries(cs.map((c) => [c.id, c]))

describe('waking', () => {
  it('turns "after X" into a position and back', () => {
    for (const night of ['firstNight', 'otherNight'] as const) for (const id of wakeChoices(night)) expect(wokenBefore(wakeAfter(id, night), night)).toBe(id)
  })
  it('reads whole, tiny and huge imported positions', () => {
    expect(wokenBefore(0.5, 'firstNight')).toBe('dusk')
    expect(wokenBefore(3, 'firstNight')).toBe(NIGHT_SHEET.firstNight[2])
    expect(wakeChoices('firstNight')).toContain(wokenBefore(9999, 'firstNight'))
  })
  it('starts every team somewhere that wakes', () => {
    for (const team of ['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'] as const) for (const night of ['firstNight', 'otherNight'] as const) expect(defaultWake(team, night)).toBeGreaterThan(0)
  })
  it('keeps the waking places of an official character that is being reworked', () => {
    const imp = OFFICIAL.find((c) => c.id === 'imp')!
    const draft = seedWaking(make('', { name: 'Imp', team: 'demon', ability: imp.ability }))
    expect(draft.firstNight).toBe(0)
    expect(draft.otherNight).toBe(NIGHT_SHEET.otherNight.indexOf('imp') - 0.5)
    expect(seedWaking(make('', { name: 'Imp' })).otherNight).toBe(0)
  })
  it('names the neighbours on this script, before the character has an id', () => {
    const doc = { ...emptyDoc(), characterIds: ['poisoner', 'chef', 'empath'] }
    expect(wakeNeighbours(doc, make('', { firstNight: wakeAfter('chef', 'firstNight') }), 'firstNight')).toEqual({ before: 'Chef', after: 'Empath' })
  })
})

describe('Storyteller text', () => {
  it('spaces inserted markers', () => {
    expect(insertPiece('Choose a player.', 16, 16, ':reminder:')).toEqual({ text: 'Choose a player. :reminder:', start: 27, end: 27 })
    expect(insertPiece('Show theto them', 8, 8, '*YOU ARE*').text).toBe('Show the *YOU ARE* to them')
    expect(insertPiece('', 0, 0, ':reminder:').text).toBe(':reminder:')
  })
  it('turns a selection into an info token, or selects a placeholder', () => {
    expect(insertCustomToken('Show you rode', 5, 13)).toEqual({ text: 'Show *YOU RODE*', start: 6, end: 14 })
    const blank = insertCustomToken('Show', 4, 4)
    expect(blank.text.slice(blank.start, blank.end)).toBe('YOUR TEXT')
  })
})

describe('field problems', () => {
  const doc = emptyDoc()
  it('files each problem under its field, without the name in front', () => {
    const p = fieldProblems(doc, make('', { name: '', ability: '' }))
    expect(p.name?.text).toBe('Needs a name.')
    expect(p.ability?.text).toBe('Needs an ability.')
    const tricky = fieldProblems(doc, make('a', { name: 'Duke: the Elder', ability: 'x'.repeat(251) }))
    expect(tricky.ability?.text).toMatch(/^Ability is 251/)
  })
  it('finds the long night text and missing instructions', () => {
    const p = fieldProblems(doc, make('a', { firstNight: 1, otherNight: 1, otherNightReminder: 'x'.repeat(501) }))
    expect(p.firstText?.severity).toBe('warning')
    expect(p.otherText?.severity).toBe('error')
  })
  it('notices setup text', () => expect(fieldProblems(doc, make('a', { ability: 'Good. [+1 Outsider]' })).setup).toBeTruthy())
})

it('validates raw app features', () => {
  expect(parseSpecial('  ')).toEqual({ value: undefined })
  expect(parseSpecial('[{"type":"selection","name":"bag-disabled"}]').value).toHaveLength(1)
  for (const bad of ['{', '{}', '[1]', '[{"type":"x"}]', '[{"type":"a","name":"b","value":{}}]', '[null]']) expect(parseSpecial(bad).error, bad).toBeTruthy()
})
it('ignores bookkeeping when looking for edits', () => {
  const a = make('a')
  expect(isChanged(a, { ...a, updatedAt: 1 })).toBe(false)
  expect(isChanged(a, { ...a, notes: 'x' })).toBe(true)
})
it('searches without accents, apostrophes or word order', () => {
  expect(matches('advocate devils', 'Devil’s Advocate')).toBe(true)
  expect(matches('', 'Imp')).toBe(true)
  expect(matches('worm', 'Imp')).toBe(false)
})

describe('gallery', () => {
  it('prefers the version in the open script', () => {
    expect(allHomebrew(lib(make('a', { name: 'Old' })), lib(make('a', { name: 'New' }))).map((c) => c.name)).toEqual(['New'])
  })
  it('exports valid JSON that keeps night positions and imports again', () => {
    const ajv = new Ajv({ strict: false })
    addFormats(ajv)
    const cs = [make('rider', { firstNight: 44.5, firstNightReminder: 'Wake.', jinxes: [{ id: 'imp', reason: 'So.' }], notes: 'secret' }), make('dancer'), make('mourner'), make('witness')]
    const json = charactersToJson(cs, {}, 'Me')
    const valid = ajv.compile(schema)
    expect(valid(json), JSON.stringify(valid.errors)).toBe(true)
    expect(JSON.stringify(json)).not.toContain('secret')
    const back = fromScriptJson(JSON.stringify(json)).doc.customs
    expect(back.rider.firstNight).toBe(44.5)
    expect(mergeImported(lib(...cs), Object.values(back))).toEqual({ added: [], skipped: 4 })
  })
  it('keeps both when a different character has a taken id, and repoints jinxes', () => {
    const { added } = mergeImported(lib(make('rider')), [make('rider', { ability: 'Different.' }), make('dancer', { jinxes: [{ id: 'rider', reason: 'x' }] })])
    expect(added.map((c) => c.id)).toEqual(['rider2', 'dancer'])
    expect(added[1].jinxes[0].id).toBe('rider2')
  })
})

describe('token', () => {
  it('fits every name on its arc', () => {
    for (const name of ['Imp', "Devil's Advocate", 'W'.repeat(30), 'Émigré of the Sands', ...OFFICIAL.map((c) => c.name)]) expect((textWidth(name, 'name') + name.length * NAME_SPACING) * nameSize(name)).toBeLessThanOrEqual(NAME_ARC + 0.01)
  })
  it('keeps the whole ability and leaves room for the art', () => {
    for (const text of [...OFFICIAL.map((c) => c.ability), 'word '.repeat(50).trim()]) {
      const layout = layoutAbility(text)!
      expect(layout.lines.map((l) => l.text).join(' ').replaceAll('\u00a0', ' ')).toBe(text.split(/\s+/).join(' '))
      expect(layout.bottom, text).toBeLessThan(90)
    }
  })
  it('renders to static HTML with fallback colours, eager pictures and unclashing ids', () => {
    const html = ['Each day, you might be drunk. '.repeat(6).trim(), 'Short.'].map((ability) => renderToStaticMarkup(createElement(Token, { character: make('a', { ability }), size: 200, showName: true, showAbility: true }))).join('')
    expect(html).toContain('--token-face, #')
    expect(html).not.toContain('loading="lazy"')
    const paths = [...html.matchAll(/<path id="([^"]+)" d="([^"]+)"/g)]
    const byId = new Map<string, string>()
    for (const [, id, d] of paths) { expect(byId.get(id) ?? d).toBe(d); byId.set(id, d) }
  })
})

it('has distinct glyphs that only show currentColor', () => {
  expect(GLYPHS.length).toBeGreaterThanOrEqual(40)
  expect(new Set(GLYPHS.map((g) => g.id)).size).toBe(GLYPHS.length)
  for (const g of GLYPHS) {
    expect(g.body.replace(/<mask[\s\S]*?<\/mask>/g, ''), g.id).not.toMatch(/#(?!cut-)[0-9a-f]{3}/i)
    expect(g.body, g.id).not.toMatch(/NaN|undefined/)
  }
})
