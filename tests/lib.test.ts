import schema from '@official/script-schema.json'
import type { ScriptDoc } from '@shared/types'
import Ajv from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { describe, expect, it } from 'vitest'
import { OFFICIAL, OFFICIAL_BY_ID } from '@/lib/data'
import { activeJinxes, emptyDoc, newCustomCharacter, parseProject, sortForSheet, uniqueId } from '@/lib/doc'
import { exportPriorities, nightSteps } from '@/lib/night'
import { fromScriptJson, toScriptJson } from '@/lib/scriptJson'
import { validate } from '@/lib/validate'

const ajv = new Ajv({ strict: false })
addFormats(ajv)
const valid = ajv.compile(schema)

const custom = (id: string, patch = {}) => ({ ...newCustomCharacter(), id, name: id, ability: `Ability of ${id}.`, ...patch })
const doc = (ids: string[], customs = [] as ReturnType<typeof custom>[]): ScriptDoc => ({
  ...emptyDoc('Tester'), characterIds: ids, customs: Object.fromEntries(customs.map((c) => [c.id, c]))
})
const TB = ['washerwoman', 'empath', 'butler', 'poisoner', 'imp']

describe('script JSON', () => {
  it('exports officials as ids and passes the official schema', () => {
    const json = toScriptJson(doc(TB))
    expect(json.slice(1)).toEqual(TB)
    expect(json[0]).not.toHaveProperty('firstNight')
    expect(valid(json), JSON.stringify(valid.errors)).toBe(true)
  })
  it('exports homebrew that passes the official schema and survives a round trip', () => {
    const c = custom('sandrider', { firstNight: 40.5, firstNightReminder: 'Wake them.', reminders: ['Mounted'], setup: true, jinxes: [{ id: 'imp', reason: 'Because.' }], art: { kind: 'url', urls: ['https://example.com/a.png'] } })
    const d = doc([...TB, 'sandrider'], [c])
    const json = toScriptJson(d)
    expect(valid(json), JSON.stringify(valid.errors)).toBe(true)
    const back = fromScriptJson(JSON.stringify(json))
    expect(back.warnings).toEqual([])
    expect(back.doc.characterIds).toEqual(d.characterIds)
    expect(back.doc.customs.sandrider).toMatchObject({ name: 'sandrider', ability: c.ability, reminders: ['Mounted'], setup: true, jinxes: c.jinxes, art: c.art })
    expect(nightSteps(back.doc, 'firstNight').map((s) => s.id)).toEqual(nightSteps(d, 'firstNight').map((s) => s.id))
  })
  it('never writes private notes, and uses the hosted icon folder for local art', () => {
    const d = doc([...TB, 'x'], [custom('x', { notes: 'SECRET', art: { kind: 'glyph', glyph: 'sun' } })])
    expect(JSON.stringify(toScriptJson(d))).not.toContain('SECRET')
    d.meta.imageBaseUrl = 'https://example.com/icons/'
    expect((toScriptJson(d).at(-1) as { image: string }).image).toBe('https://example.com/icons/x.png')
  })
  it('reads legacy formats and reports what it skips', () => {
    const { doc: d, warnings } = fromScriptJson(JSON.stringify([{ id: 'fang_gu' }, 'lil-monsta', { id: 'nope' }, OFFICIAL_BY_ID.get('imp')]))
    expect(d.characterIds).toEqual(['fanggu', 'lilmonsta', 'imp'])
    expect(warnings).toHaveLength(1)
  })
  it('keeps a changed official as homebrew under a new id', () => {
    const { doc: d } = fromScriptJson(JSON.stringify([{ id: 'imp', name: 'Imp', team: 'demon', ability: 'Different.' }]))
    expect(d.characterIds).toEqual(['imp2'])
  })
  it('rejects non-scripts readably', () => {
    expect(() => fromScriptJson('{')).toThrow('not valid JSON')
    expect(() => fromScriptJson('{}')).toThrow('not a Clocktower script')
  })
})

describe('night order', () => {
  it('follows the official sheet and slots homebrew by number', () => {
    const d = doc([...TB, 'x'], [custom('x', { firstNight: 0.5 })])
    const ids = nightSteps(d, 'firstNight').map((s) => s.id)
    expect(ids.slice(0, 2)).toEqual(['dusk', 'x'])
    expect(ids.at(-1)).toBe('dawn')
  })
  it('honours a manual order, dropping absent ids and inserting new ones', () => {
    const d = { ...doc(TB), otherNight: ['dusk', 'imp', 'gone', 'poisoner', 'dawn'] }
    const ids = nightSteps(d, 'otherNight').map((s) => s.id)
    expect(ids.indexOf('imp')).toBeLessThan(ids.indexOf('poisoner'))
    expect(ids).toContain('empath')
    expect(ids).not.toContain('gone')
  })
  it('gives every waking homebrew character a positive increasing priority', () => {
    const d = { ...doc([...TB, 'x', 'y'], [custom('x', { firstNight: 5 }), custom('y', { firstNight: 5 })]), firstNight: ['x', 'dusk', 'y', 'dawn'] }
    const p = exportPriorities(d, 'firstNight')
    expect(p.get('x')).toBeGreaterThan(0)
    expect(p.get('y')!).toBeGreaterThan(p.get('x')!)
  })
})

describe('document', () => {
  it('finds jinxes only between characters on the script', () => {
    expect(activeJinxes(doc(['alchemist', 'boffin']))).toHaveLength(1)
    expect(activeJinxes(doc(['alchemist']))).toHaveLength(0)
  })
  it('makes ids that avoid officials and siblings', () => {
    expect(uniqueId('Imp', [])).toBe('imp2')
    expect(uniqueId('Sand Rider!', ['sandrider'])).toBe('sandrider2')
  })
  it('round-trips a project and rejects other JSON', () => {
    const d = doc([...TB, 'x'], [custom('x')])
    expect(parseProject(JSON.stringify(d))).toEqual(d)
    expect(() => parseProject('{"a":1}')).toThrow('not a Sandscript project')
  })
  it('suggests the Bootlegger for homebrew', () => {
    expect(validate(doc([...TB, 'x'], [custom('x')])).some((i) => i.addId === 'bootlegger')).toBe(true)
  })
  it('has bundled data', () => expect(OFFICIAL.length).toBeGreaterThan(170))
})

describe('sortForSheet', () => {
  const sheet = new Set(['townsfolk', 'outsider', 'minion', 'demon'])
  // The official data lists each base script in its sheet order.
  it.each(['tb', 'bmr', 'snv'])('leaves %s in its official order', (edition) => {
    const script = OFFICIAL.filter((c) => c.edition === edition && sheet.has(c.team))
    expect(script.length).toBeGreaterThan(20)
    expect(sortForSheet([...script].reverse()).map((c) => c.id)).toEqual(script.map((c) => c.id))
  })
  it('puts each dawn between each night and each day', () => {
    const make = (id: string, ability: string): ReturnType<typeof newCustomCharacter> => ({ ...newCustomCharacter('minion'), id, name: id, ability })
    const sorted = sortForSheet([make('c', 'Each day, nominate.'), make('b', 'Each dawn, choose a player.'), make('a', 'Each night*, choose a player.')])
    expect(sorted.map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })
})
