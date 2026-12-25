/** Pure helpers over ScriptDoc. Nothing here mutates its input. */
import { TEAMS, type Character, type CustomCharacter, type Jinx, type ScriptDoc, type Team } from '@shared/types'
import { OFFICIAL_BY_ID, OFFICIAL_JINXES, normalizeId } from './data'

export const emptyDoc = (author = ''): ScriptDoc => ({
  version: 1,
  meta: { name: 'Untitled script', author, bootlegger: [] },
  characterIds: [],
  customs: {}
})

/** Project homebrew first, so it can never be shadowed by an official id. */
export const getCharacter = (doc: ScriptDoc, id: string): Character | undefined =>
  Object.hasOwn(doc.customs, id) ? doc.customs[id] : OFFICIAL_BY_ID.get(id)

export const scriptCharacters = (doc: ScriptDoc): Character[] =>
  doc.characterIds.map((id) => getCharacter(doc, id)).filter((c): c is Character => !!c)

export const byTeam = (characters: Character[]): Record<Team, Character[]> => {
  const out = Object.fromEntries(TEAMS.map((t) => [t, [] as Character[]])) as Record<Team, Character[]>
  for (const c of characters) out[c.team].push(c)
  return out
}

export const newCustomCharacter = (team: Team = 'townsfolk'): CustomCharacter => ({
  source: 'custom', id: '', name: '', team, ability: '', flavor: '', firstNight: 0, otherNight: 0,
  firstNightReminder: '', otherNightReminder: '', reminders: [], remindersGlobal: [], setup: false,
  jinxes: [], art: { kind: 'none' }, notes: '', updatedAt: Date.now()
})

/** An id derived from `name` that no official or listed character uses. */
export const uniqueId = (name: string, taken: Iterable<string>, prefix = ''): string => {
  const used = new Set(taken)
  const base = (prefix + (normalizeId(name) || 'character')).slice(0, 44)
  let id = base
  for (let n = 2; used.has(id) || OFFICIAL_BY_ID.has(id); n++) id = `${base}${n}`
  return id
}

export interface ActiveJinx { a: Character; b: Character; reason: string; source: 'official' | 'custom' }

/** Jinxes where both characters are on the script, de-duplicated. A homebrew jinx overrides an official one. */
export const activeJinxes = (doc: ScriptDoc): ActiveJinx[] => {
  const chars = new Map(scriptCharacters(doc).map((c) => [c.id, c]))
  const out = new Map<string, ActiveJinx>()
  const add = (aId: string, bId: string, reason: string, source: ActiveJinx['source']): void => {
    const a = chars.get(aId)
    const b = chars.get(bId)
    if (!a || !b || a === b) return
    const key = [aId, bId].sort().join('|')
    if (!out.has(key)) out.set(key, { a, b, reason, source })
  }
  for (const c of chars.values()) if (c.source === 'custom') c.jinxes.forEach((j: Jinx) => add(c.id, j.id, j.reason, 'custom'))
  for (const j of OFFICIAL_JINXES) add(j.a, j.b, j.reason, 'official')
  return [...out.values()]
}

/** Official ordering convention: by ability opening, then by length. */
const OPENINGS = [
  'you start knowing', 'each night,', 'each night*', 'each night', 'each dawn', 'each day', 'once per game, at night,', 'once per game, at night*', 'once per game, at night',
  'once per game, during the day', 'once per game', 'on your 1st night', 'on your 1st day', 'you think', 'you are', 'you have', 'you do not know',
  'you might', 'you', 'when you die', 'when you learn', 'when', 'if you die', 'if you died', 'if you are', 'if you', 'if the demon dies', 'if', 'all players', 'all', 'the 1st time', 'the', 'good', 'evil', 'players', 'minions'
]
export const sortForSheet = (characters: Character[]): Character[] => {
  const rank = (c: Character): number => {
    const text = c.ability.toLowerCase()
    const i = OPENINGS.findIndex((o) => text.startsWith(o))
    return i < 0 ? OPENINGS.length : i
  }
  return [...characters].sort(
    (a, b) => TEAMS.indexOf(a.team) - TEAMS.indexOf(b.team) || rank(a) - rank(b) || a.ability.length - b.ability.length || a.name.localeCompare(b.name)
  )
}

/** Parses a .sandscript file, tolerating missing optional fields. Throws a readable Error. */
export const parseProject = (content: string): ScriptDoc => {
  const raw = JSON.parse(content) as Partial<ScriptDoc>
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw) || !raw.meta || !Array.isArray(raw.characterIds)) throw new Error('This is not a Sandscript project.')
  if (typeof raw.version === 'number' && raw.version > 1) throw new Error('This project was made with a newer version of Sandscript.')
  const base = emptyDoc()
  const customs = Object.fromEntries(
    Object.entries(raw.customs ?? {}).map(([id, c]) => [id, { ...newCustomCharacter(c.team), ...c, id, source: 'custom' as const }])
  )
  const doc: ScriptDoc = { ...base, ...raw, version: 1, meta: { ...base.meta, ...raw.meta }, customs, characterIds: [] }
  doc.characterIds = [...new Set(raw.characterIds)].filter((id) => getCharacter(doc, id))
  return doc
}
