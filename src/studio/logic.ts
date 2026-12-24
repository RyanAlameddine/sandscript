/** Pure helpers behind the studio and the character gallery. */
import type { Character, CustomCharacter, Jinx, NightKey, ScriptDoc, Special, Team } from '@shared/types'
import { NIGHT_SHEET, OFFICIAL_BY_ID, normalizeId } from '../lib/data'
import { emptyDoc, uniqueId } from '../lib/doc'
import { SPECIAL_STEPS, nightSteps } from '../lib/night'
import { toScriptJson } from '../lib/scriptJson'
import { checkCustom, type Issue } from '../lib/validate'

/* Waking */

/** Everything a character can wake after, in official order. */
export const wakeChoices = (night: NightKey): string[] => NIGHT_SHEET[night].filter((id) => id !== 'dawn')
export const wakeAfter = (id: string, night: NightKey): number => NIGHT_SHEET[night].indexOf(id) + 0.5
/** The night-sheet entry just before `position`. */
export const wokenBefore = (position: number, night: NightKey): string => {
  const sheet = NIGHT_SHEET[night]
  const i = Math.min(sheet.length - 1, Math.max(0, Math.ceil(position) - 1))
  return sheet[i] === 'dawn' ? sheet[i - 1] : sheet[i]
}
/** A sensible place to start: beside a familiar character of the same team. */
const NEIGHBOUR: Record<NightKey, Partial<Record<Team, string>>> = {
  firstNight: { townsfolk: 'chef', outsider: 'butler', minion: 'poisoner', demon: 'pukka' },
  otherNight: { townsfolk: 'empath', outsider: 'butler', minion: 'poisoner', demon: 'imp' }
}
export const defaultWake = (team: Team, night: NightKey): number => wakeAfter(NEIGHBOUR[night][team] ?? 'dusk', night)

/** A new character copied from an official one starts at the official one's places in the night. */
export const seedWaking = (draft: CustomCharacter): CustomCharacter => {
  const source = OFFICIAL_BY_ID.get(normalizeId(draft.name))
  if (draft.id || draft.firstNight || draft.otherNight || !source || source.ability !== draft.ability) return draft
  const place = (night: NightKey): number => Math.max(0, NIGHT_SHEET[night].indexOf(source.id) - 0.5)
  return { ...draft, firstNight: place('firstNight'), otherNight: place('otherNight') }
}

/** Who wakes just before and after `draft` if it were on this script. */
export const wakeNeighbours = (doc: ScriptDoc, draft: CustomCharacter, night: NightKey): { before?: string; after?: string } => {
  const id = draft.id || ' draft'
  const steps = nightSteps({ ...doc, customs: { ...doc.customs, [id]: { ...draft, id } }, characterIds: [...doc.characterIds.filter((x) => x !== id), id] }, night)
  const i = steps.findIndex((s) => s.id === id)
  return { before: steps[i - 1]?.name, after: steps[i + 1]?.name }
}

/* Storyteller text */

export const INFO_TOKENS = ['YOU ARE', 'THIS CHARACTER SELECTED YOU', 'THIS PLAYER IS', 'THESE CHARACTERS ARE NOT IN PLAY', 'THESE ARE YOUR MINIONS', 'THIS IS THE DEMON', 'USE YOUR ABILITY?']

export interface Edit { text: string; start: number; end: number }
/** Replaces the selection, spacing the new piece from its neighbours. */
export const insertPiece = (text: string, start: number, end: number, piece: string): Edit => {
  const before = text.slice(0, start)
  const after = text.slice(end)
  const lead = before && !/[\s(]$/.test(before) ? ' ' : ''
  const trail = after && !/^[\s.,;:!?)]/.test(after) ? ' ' : ''
  const caret = before.length + lead.length + piece.length + trail.length
  return { text: before + lead + piece + trail + after, start: caret, end: caret }
}
/** Turns the selected words into an info token, or inserts a placeholder and selects it. */
export const insertCustomToken = (text: string, start: number, end: number): Edit => {
  const words = text.slice(start, end).replace(/\*/g, '').trim().toUpperCase() || 'YOUR TEXT'
  const edit = insertPiece(text, start, end, `*${words}*`)
  const at = edit.text.indexOf(`*${words}*`, start)
  return { text: edit.text, start: at + 1, end: at + 1 + words.length }
}

/* Field problems */

export type FieldKey = 'name' | 'ability' | 'setup' | 'flavor' | 'firstText' | 'otherText' | 'reminders' | 'art'
export interface Problem { severity: Issue['severity']; text: string }
/** checkCustom's findings by form field, without the character's name in front. */
export const fieldProblems = (doc: ScriptDoc, draft: CustomCharacter): Partial<Record<FieldKey, Problem>> => {
  const out: Partial<Record<FieldKey, Problem>> = {}
  checkCustom(doc, draft, (issue) => {
    const key = issue.id.slice(draft.id.length + 1)
    const message = issue.message.slice(issue.message.indexOf(': ', (draft.name.trim() || 'Unnamed character').length) + 2)
    const problem = { severity: issue.severity, text: message.charAt(0).toUpperCase() + message.slice(1) }
    const put = (field: FieldKey): void => { out[field] ??= problem }
    if (key.startsWith('name')) put('name')
    else if (key.startsWith('ability')) put('ability')
    else if (key.startsWith('flavor')) put('flavor')
    else if (key.startsWith('reminders')) put('reminders')
    else if (key === 'night-long') {
      if ((draft.firstNightReminder ?? '').trim().length > 500) put('firstText')
      if ((draft.otherNightReminder ?? '').trim().length > 500) put('otherText')
    } else if (key === 'first-text') put('firstText')
    else if (key === 'other-text') put('otherText')
    else if (key === 'art-local') put('art')
    else if (key === 'setup') put('setup')
  })
  return out
}

export const hasSetupText = (ability: string): boolean => /\[[^\]]+\]/.test(ability)

/** Reads the raw app-integration list. Empty text means none. */
export const parseSpecial = (text: string): { value?: Special[]; error?: string } => {
  if (!text.trim()) return { value: undefined }
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { error: 'This is not valid JSON. Check the quotes, commas and brackets.' } }
  if (!Array.isArray(raw)) return { error: 'Put the features in a list: [ … ].' }
  for (const [i, item] of raw.entries()) {
    const o = item as Partial<Special> | null
    if (!o || typeof o !== 'object' || typeof o.type !== 'string' || !o.type || typeof o.name !== 'string' || !o.name) return { error: `Feature ${i + 1} needs a "type" and a "name", both in quotes.` }
    if (o.value !== undefined && typeof o.value !== 'string' && typeof o.value !== 'number') return { error: `The "value" of feature ${i + 1} must be text or a number.` }
  }
  return { value: raw.length ? (raw as Special[]) : undefined }
}

/** What an edit changed, ignoring bookkeeping. */
export const isChanged = (a: CustomCharacter, b: CustomCharacter): boolean => JSON.stringify({ ...a, updatedAt: 0 }) !== JSON.stringify({ ...b, updatedAt: 0 })

/* Gallery */

type Library = Record<string, CustomCharacter>
/** Every homebrew character; the version in the open script wins. Newest first. */
export const allHomebrew = (library: Library, customs: Library): CustomCharacter[] => Object.values({ ...library, ...customs }).sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name))

const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f’‘']/g, '').toLowerCase()
/** Every word has to appear in one of `texts`. */
export const matches = (query: string, ...texts: (string | undefined)[]): boolean => {
  const all = fold(texts.filter(Boolean).join(' '))
  return fold(query).split(/\s+/).every((w) => all.includes(w))
}

export const stepName = (id: string, characters: (id: string) => Character | undefined): string => SPECIAL_STEPS[id]?.name ?? characters(id)?.name ?? id

/** Official script JSON holding just these characters, keeping their own night positions. */
export const charactersToJson = (characters: CustomCharacter[], embedded: Record<string, string> = {}, author = ''): unknown[] => {
  const byId = new Map(characters.map((c) => [c.id, c]))
  const doc: ScriptDoc = { ...emptyDoc(), characterIds: [...byId.keys()], customs: Object.fromEntries(byId) }
  const entries = toScriptJson(doc, { images: 'embed', embedded }).slice(1) as { id: string }[]
  const meta = { id: '_meta', name: characters.length === 1 ? characters[0].name.trim() || 'Character' : 'My characters', ...(author.trim() && { author: author.trim() }) }
  return [meta, ...entries.map((o) => ({ ...o, firstNight: byId.get(o.id)!.firstNight, otherNight: byId.get(o.id)!.otherNight }))]
}

const essence = (c: CustomCharacter): string => JSON.stringify([
  c.name.trim(), c.team, c.ability.trim(), c.firstNightReminder?.trim() ?? '', c.otherNightReminder?.trim() ?? '', c.reminders.filter(Boolean), c.setup
])
/** Adds imported characters beside the existing ones. Copies are skipped; a different character with a taken id gets a new id. */
export const mergeImported = (existing: Library, incoming: CustomCharacter[]): { added: CustomCharacter[]; skipped: number } => {
  const ids = new Map<string, string>()
  const taken = new Set(Object.keys(existing))
  const fresh: CustomCharacter[] = []
  let skipped = 0
  for (const c of incoming) {
    const twin = existing[c.id]
    if (twin && essence(twin) === essence(c)) { skipped++; continue }
    const id = taken.has(c.id) ? uniqueId(c.id, taken) : c.id
    taken.add(id)
    ids.set(c.id, id)
    fresh.push({ ...c, id })
  }
  const fix = (j: Jinx): Jinx => ({ ...j, id: ids.get(j.id) ?? j.id })
  return { added: fresh.map((c) => ({ ...c, jinxes: c.jinxes.map(fix) })), skipped }
}
