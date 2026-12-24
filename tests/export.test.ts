import schema from '@official/script-schema.json'
import type { CustomCharacter, NightKey, ScriptDoc } from '@shared/types'
import Ajv from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { describe, expect, it } from 'vitest'
import { NIGHT_SHEET, OFFICIAL } from '@/lib/data'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { exportPriorities, nightSteps } from '@/lib/night'
import { fromScriptJson, httpUrl, readProject, toScriptJson } from '@/lib/scriptJson'

const ajv = new Ajv({ strict: false })
addFormats(ajv)
const valid = ajv.compile(schema)
const expectValid = (json: unknown): void => { expect(valid(json), JSON.stringify(valid.errors)).toBe(true) }

const custom = (id: string, patch: Partial<CustomCharacter> = {}): CustomCharacter => ({ ...newCustomCharacter(), id, name: id, ability: `Ability of ${id}.`, ...patch })
const doc = (ids: string[], customs: CustomCharacter[] = [], patch: Partial<ScriptDoc> = {}): ScriptDoc => ({
  ...emptyDoc('Tester'), characterIds: [...ids, ...customs.map((c) => c.id)], customs: Object.fromEntries(customs.map((c) => [c.id, c])), ...patch
})
const TB = ['washerwoman', 'empath', 'butler', 'poisoner', 'imp']
const load = (...entries: unknown[]) => fromScriptJson(JSON.stringify(entries))
const full = (id: string, patch = {}): object => ({ id, name: id, team: 'townsfolk', ability: 'Does things.', ...patch })
const ids = (d: ScriptDoc, night: NightKey): string[] => nightSteps(d, night).map((s) => s.id)

describe('export', () => {
  const everything = (id: string, i: number): CustomCharacter => custom(id, {
    team: (['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'] as const)[i % 7], flavor: 'Flavour', edition: 'mine',
    firstNight: i % 3 ? 10 + i / 7 : 0, otherNight: 5e9, firstNightReminder: 'Wake. :reminder:', otherNightReminder: 'Again *YOU ARE*.',
    reminders: ['One', 'Two', ''], remindersGlobal: ['Everywhere'], setup: true, notes: 'SECRET',
    special: [{ type: 'signal', name: 'card', value: 'Card', time: 'night', global: 'minion' }], jinxes: [{ id: 'imp', reason: 'Because.' }, { id: 'spy', reason: ' ' }],
    art: i % 2 ? { kind: 'url', urls: [' https://example.com/a b.png ', 'javascript:alert(1)', 'http://example.com/2.png', 'https://example.com/3.png', 'https://example.com/4.png'] } : { kind: 'glyph', glyph: 'sun' }
  })
  const heavy = doc(TB, Array.from({ length: 40 }, (_, i) => everything(`brew${i}`, i)))
  heavy.meta = { name: ' Heavy ', author: 'Me', logo: 'https://example.com/logo one.png', background: 'javascript:alert(1)', almanac: 'https://example.com', hideTitle: true, bootlegger: ['Rule', ' '] }

  it('fits the official schema with every field in use, whatever happens to the pictures', () => {
    expectValid(toScriptJson(heavy))
    expectValid(toScriptJson({ ...heavy, meta: { ...heavy.meta, imageBaseUrl: 'https://example.com/my icons/' } }))
    const embedded = Object.fromEntries(Object.keys(heavy.customs).map((id) => [id, 'data:image/png;base64,AAAA']))
    expectValid(toScriptJson(heavy, { images: 'embed', embedded }))
    expect(JSON.stringify(toScriptJson(heavy))).not.toMatch(/SECRET|javascript:/)
  })
  it('exports every official character as an id the schema accepts', () => expectValid(toScriptJson(doc(OFFICIAL.map((c) => c.id)))))
  it('ignores an icon folder that is not a web address', () => {
    for (const imageBaseUrl of ['javascript:alert(1)', 'https://', 'icons/', 'C:\\icons']) {
      const json = toScriptJson(doc(TB, [custom('x', { art: { kind: 'glyph', glyph: 'sun' } })], { meta: { name: 'A', author: '', bootlegger: [], imageBaseUrl } }))
      expect(json.at(-1)).not.toHaveProperty('image')
    }
  })
  it('is stable: exporting an import of an export changes nothing', () => {
    const once = toScriptJson(heavy)
    expect(toScriptJson(fromScriptJson(JSON.stringify(once)).doc)).toEqual(once)
  })
})

describe('import', () => {
  it('accepts web addresses only for links and pictures', () => {
    const { doc: d } = load({ id: '_meta', name: 'A', logo: 'javascript:alert(1)', background: 'file:///c:/x', almanac: 'javascript:alert(1)' }, full('a', { image: ['javascript:alert(1)'] }), full('b', { image: 'data:text/html,<script>' }))
    expect(d.meta).toMatchObject({ logo: undefined, background: undefined, almanac: undefined })
    expect(Object.values(d.customs).map((c) => c.art.kind)).toEqual(['none', 'none'])
    expect(httpUrl('HTTPS://Example.com/x')).toBe('https://example.com/x')
  })
  it('keeps both characters when two share an id, with references meaning the first', () => {
    const { doc: d } = load({ id: '_meta', name: 'A', firstNight: ['same', 'dusk', 'dawn'] }, full('same', { firstNight: 1 }), full('same', { ability: 'Other.', firstNight: 2 }), full('z', { jinxes: [{ id: 'same', reason: 'R' }] }))
    expect(d.characterIds).toEqual(['same', 'same2', 'z'])
    expect(d.customs.z.jinxes[0].id).toBe('same')
    expect(ids(d, 'firstNight')[0]).toBe('same')
  })
  it('drops exact repeats', () => expect(load('imp', 'imp', full('a'), full('a')).doc.characterIds).toEqual(['imp', 'a']))
  it('survives prototype names and night-step names as ids', () => {
    const { doc: d } = load('constructor', '__proto__', 'toString', full('__proto__'), full('constructor'), full('Dawn', { firstNight: 3 }), 'imp')
    expect(d.characterIds).toEqual(['proto', 'constructor2', 'dawn2', 'imp'])
    expect(Object.getPrototypeOf(d.customs)).toBe(Object.prototype)
    expect(ids(d, 'firstNight').filter((x) => x === 'dawn')).toHaveLength(1)
    expect(ids(d, 'firstNight')).toContain('dawn2')
  })
  it('skips junk entries and tolerates junk fields', () => {
    const { doc: d, warnings } = load(null, 5, [], ['imp'], {}, { id: 7 }, { id: 'imp' }, {
      ...full('odd'), team: 'Traveler', image: 9, reminders: 'x', remindersGlobal: [1, 'ok'], jinxes: [null, 'x', { id: 4 }], special: ['x', { type: 'vote', name: 'hidden' }], firstNight: '12.5', otherNight: 'soon', setup: 'yes'
    })
    expect(warnings.length).toBeGreaterThan(4)
    expect(d.characterIds).toEqual(['imp', 'odd'])
    expect(d.customs.odd).toMatchObject({ team: 'traveller', firstNight: 12.5, otherNight: 0, reminders: [], remindersGlobal: ['ok'], setup: false, special: [{ type: 'vote', name: 'hidden' }] })
    expect(() => toScriptJson(d)).not.toThrow()
  })
  it('names without Latin letters do not swallow each other', () => {
    const { doc: d } = load({ id: '_meta', name: 'A', otherNight: ['沙漠', '月亮', 'dusk', 'dawn'] }, full('沙漠', { otherNight: 1 }), full('月亮', { otherNight: 1 }))
    expect(d.characterIds).toEqual(['character', 'character2'])
    expect(ids(d, 'otherNight')).toEqual(['character', 'character2', 'dusk', 'dawn'])
  })
  it('handles 300 entries quickly', () => {
    const start = performance.now()
    const { doc: d } = load(...Array.from({ length: 300 }, (_, i) => full(`c${i}`, { firstNight: i + 1, otherNight: 9 })))
    expect(d.characterIds).toHaveLength(300)
    const p = [...exportPriorities(d, 'otherNight').values()]
    expect(new Set(p).size).toBe(300)
    expect(performance.now() - start).toBeLessThan(2000)
  })
  it('keeps the night order automatic unless it was really changed', () => {
    const d = doc(TB, [custom('x', { firstNight: 20 })])
    expect(fromScriptJson(JSON.stringify(toScriptJson(d))).doc.firstNight).toBeUndefined()
    const manual = { ...d, firstNight: ['dusk', 'butler', 'x', 'poisoner', 'dawn'] }
    expect(ids(fromScriptJson(JSON.stringify(toScriptJson(manual))).doc, 'firstNight')).toEqual(ids(manual, 'firstNight'))
  })
  it('reads a file that starts with a byte-order mark', () => expect(fromScriptJson('\uFEFF["imp"]').doc.characterIds).toEqual(['imp']))
})

describe('night priorities', () => {
  /** The order another tool would build from the numbers alone. */
  const byNumber = (d: ScriptDoc, night: NightKey): string[] => {
    const p = exportPriorities(d, night)
    const at = (id: string): number => p.get(id) ?? NIGHT_SHEET[night].indexOf(id)
    return ids(d, night).sort((a, b) => at(a) - at(b))
  }
  const brew = (...at: number[]): CustomCharacter[] => at.map((n, i) => custom(`h${i}`, { firstNight: n, otherNight: n }))

  it('reproduce the automatic order', () => {
    const d = doc([...TB, 'spy', 'godfather'], brew(0.2, 0.2, 5, 16, 16, 16.5, 40, 66.9, 80, 1e9))
    for (const night of ['firstNight', 'otherNight'] as const) {
      expect(byNumber(d, night)).toEqual(ids(d, night))
      expect(ids(d, night).at(-1)).toBe('dawn')
    }
  })
  it('stay positive and in order when homebrew comes before dusk', () => {
    const d = doc(TB, brew(1, 2, 3), { firstNight: ['h2', 'h0', 'dusk', 'h1', 'minioninfo', 'demoninfo', 'poisoner', 'washerwoman', 'empath', 'butler', 'dawn'] })
    const p = exportPriorities(d, 'firstNight')
    expect(Math.min(...p.values())).toBeGreaterThan(0)
    expect(byNumber(d, 'firstNight').filter((x) => x !== 'dusk')).toEqual(ids(d, 'firstNight').filter((x) => x !== 'dusk'))
  })
  it('keep homebrew in order when officials were moved too', () => {
    const d = doc(TB, brew(1, 2, 3, 4), { otherNight: ['dusk', 'h3', 'imp', 'h2', 'butler', 'h1', 'poisoner', 'empath', 'h0', 'dawn'] })
    const p = exportPriorities(d, 'otherNight')
    const values = ['h3', 'h2', 'h1', 'h0'].map((id) => p.get(id)!)
    expect(values).toEqual([...values].sort((a, b) => a - b))
    expect(new Set(values).size).toBe(4)
  })
  it('place characters that act after dawn where the official sheet does', () => expect(ids(doc(['leviathan', 'chef']), 'firstNight').slice(-2)).toEqual(['dawn', 'leviathan']))
})

describe('project files', () => {
  it('come back as they were', () => {
    const d = doc(TB, [custom('x', { notes: 'Mine', art: { kind: 'image', dataUrl: 'data:image/png;base64,AAAA' } }), custom('y', { art: { kind: 'glyph', glyph: 'sun', color: '#aa3300' } })], { firstNight: ['dusk', 'dawn'] })
    expect(readProject(JSON.stringify(d))).toEqual(d)
  })
  it('are repaired field by field', () => {
    const d = readProject(`{"version":1,"meta":{"name":5,"bootlegger":"x","almanac":"javascript:alert(1)"},"characterIds":["imp","toString","constructor","__proto__",7,"bad","dawn"],"firstNight":{},
      "customs":{"__proto__":{"name":"P","team":"nobody"},"bad":{"name":"B","reminders":null,"art":{"kind":"glyph","glyph":"sun","color":"red\\"><script>"}},"nil":null,"dawn":{"name":"Dawn","firstNight":4}},"otherNight":["dawn","bad",3]}`)
    expect(d.characterIds).toEqual(['imp', 'proto', 'bad', 'dawn2'])
    expect(d.meta).toMatchObject({ name: '', bootlegger: [] })
    expect(d.meta.almanac).toBeUndefined()
    expect(d.customs.proto.team).toBe('townsfolk')
    expect(d.customs.bad).toMatchObject({ reminders: [], art: { kind: 'glyph', glyph: 'sun' } })
    expect(d.customs.bad.art).not.toHaveProperty('color')
    expect(d.firstNight).toBeUndefined()
    expect(d.otherNight).toEqual(['dawn', 'bad'])
  })
  it('are refused readably', () => {
    expect(() => readProject('nope')).toThrow('not valid JSON')
    expect(() => readProject('null')).toThrow('not a Sandscript project')
    expect(() => readProject('{"version":9,"meta":{},"characterIds":[]}')).toThrow('newer version')
  })
})
