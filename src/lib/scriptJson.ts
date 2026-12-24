/** Official script JSON (script-schema.json) import and export. */
import { TEAMS, type CharacterArt, type CustomCharacter, type ScriptDoc, type Special, type Team } from '@shared/types'
import { OFFICIAL_BY_ID, normalizeId } from './data'
import { emptyDoc, getCharacter, newCustomCharacter, parseProject, uniqueId } from './doc'
import { SPECIAL_STEPS, exportPriorities, nightSteps } from './night'

/** Ids homebrew can't have: night-order steps, and a name every JavaScript object already answers to. */
export const RESERVED_IDS: readonly string[] = [...Object.keys(SPECIAL_STEPS), 'constructor']

/** A cleaned-up http(s) address, or undefined for anything else (javascript:, data:, relative paths, half-typed text). */
export const httpUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !/^\s*https?:\/\//i.test(value)) return undefined
  try { return new URL(value.trim()).href } catch { return undefined }
}

/** File name used for a homebrew icon in an icon-pack export. */
export const iconFileName = (id: string): string => `${id}.png`

export interface ExportOptions {
  /** 'url' (default) writes only web-hosted images; 'embed' also writes local art, passed in as `embedded` data URLs. */
  images?: 'url' | 'embed'
  embedded?: Record<string, string>
}

export const imageFor = (doc: ScriptDoc, c: CustomCharacter, options: ExportOptions = {}): string | string[] | undefined => {
  if (c.art.kind === 'url') {
    const urls = c.art.urls.map(httpUrl).filter((u) => u !== undefined).slice(0, 3)
    return urls.length > 1 ? urls : urls[0]
  }
  if (c.art.kind === 'none') return undefined
  const base = httpUrl(doc.meta.imageBaseUrl)?.replace(/\/+$/, '')
  if (base) return `${base}/${iconFileName(c.id)}`
  return options.images === 'embed' ? options.embedded?.[c.id] : undefined
}

type Json = Record<string, unknown>
/** Drops undefined, empty strings and empty arrays. */
const compact = (o: Json): Json =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)))

export const toScriptJson = (doc: ScriptDoc, options: ExportOptions = {}): unknown[] => {
  const { meta } = doc
  const hasCustom = doc.characterIds.some((id) => doc.customs[id])
  const order = (night: 'firstNight' | 'otherNight'): string[] | undefined =>
    doc[night] || hasCustom ? nightSteps(doc, night).map((s) => s.id) : undefined
  const first = exportPriorities(doc, 'firstNight')
  const other = exportPriorities(doc, 'otherNight')

  const out: unknown[] = [
    compact({
      id: '_meta', name: meta.name.trim() || 'Untitled script', author: meta.author.trim(),
      logo: httpUrl(meta.logo), background: httpUrl(meta.background), almanac: httpUrl(meta.almanac), hideTitle: meta.hideTitle || undefined,
      bootlegger: meta.bootlegger.map((r) => r.trim()).filter(Boolean), firstNight: order('firstNight'), otherNight: order('otherNight')
    })
  ]
  for (const id of doc.characterIds) {
    const c = getCharacter(doc, id)
    if (!c) continue
    if (c.source === 'official') { out.push(c.id); continue }
    out.push({
      ...compact({
        id: c.id, name: c.name.trim(), image: imageFor(doc, c, options), team: c.team, edition: c.edition, flavor: c.flavor?.trim(),
        firstNightReminder: c.firstNightReminder?.trim(), otherNightReminder: c.otherNightReminder?.trim(),
        reminders: c.reminders.filter(Boolean), remindersGlobal: c.remindersGlobal?.filter(Boolean),
        jinxes: c.jinxes.filter((j) => j.id && j.reason.trim()), special: c.special
      }),
      ability: c.ability.trim(), setup: c.setup, firstNight: first.get(c.id) ?? 0, otherNight: other.get(c.id) ?? 0
    })
  }
  return out
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
/** Night positions; some tools write them as text. */
const num = (v: unknown): number => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0 }
const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v)
const isPicture = (v: unknown): v is string => typeof v === 'string' && /^data:image\//i.test(v)
/** A picture for the script itself: hosted, or embedded where that is allowed. */
const picture = (v: unknown, webOnly = false): string | undefined => (!webOnly && isPicture(v) ? v : httpUrl(v))

const parseArt = (image: unknown): CharacterArt => {
  const urls = (typeof image === 'string' ? [image] : strings(image)).filter(Boolean)
  const web = urls.map(httpUrl).filter((u) => u !== undefined)
  if (web.length) return { kind: 'url', urls: web }
  const local = urls.find(isPicture)
  return local ? { kind: 'image', dataUrl: local } : { kind: 'none' }
}

/** The fields script JSON and project files share, with every type checked. */
const readFields = (o: Json): Omit<CustomCharacter, 'source' | 'id' | 'name' | 'team' | 'art' | 'updatedAt'> => ({
  ability: str(o.ability), flavor: str(o.flavor), edition: str(o.edition) || undefined,
  firstNight: num(o.firstNight), otherNight: num(o.otherNight), firstNightReminder: str(o.firstNightReminder), otherNightReminder: str(o.otherNightReminder),
  reminders: strings(o.reminders), remindersGlobal: strings(o.remindersGlobal), setup: o.setup === true,
  special: Array.isArray(o.special) ? (o.special.filter((x) => isObject(x) && typeof x.type === 'string' && typeof x.name === 'string') as unknown as Special[]) : undefined,
  jinxes: (Array.isArray(o.jinxes) ? o.jinxes : []).filter(isObject).map((j) => ({ id: str(j.id), reason: str(j.reason) }))
})

const readTeam = (v: unknown): Team | undefined => {
  const team = str(v).toLowerCase()
  return team === 'traveler' ? 'traveller' : TEAMS.find((t) => t === team)
}

const parseJson = (content: string): unknown => {
  try { return JSON.parse(content.replace(/^\uFEFF/, '')) } catch { throw new Error('This file is not valid JSON.') }
}

export interface ImportResult { doc: ScriptDoc; warnings: string[] }

/** Parses official script JSON. Throws a readable Error when it is not a script at all. */
export const fromScriptJson = (content: string, fallbackName = 'Imported script'): ImportResult => {
  const raw = parseJson(content)
  if (!Array.isArray(raw)) throw new Error('This file is not a Clocktower script. A script is a JSON list of characters.')

  const doc = emptyDoc()
  doc.meta.name = fallbackName
  const warnings: string[] = []
  const renamed = new Map<string, string>()
  const seen = new Set<string>()

  for (const entry of raw) {
    if (typeof entry === 'string' || (isObject(entry) && Object.keys(entry).length === 1 && 'id' in entry)) {
      const source = typeof entry === 'string' ? entry : str(entry.id)
      if (source === '_meta') continue
      const id = normalizeId(source)
      if (OFFICIAL_BY_ID.has(id)) doc.characterIds.push(id)
      else warnings.push(`Skipped “${source || 'unnamed'}”: no official character has that id.`)
      continue
    }
    if (!isObject(entry)) { warnings.push('Skipped an entry that is not a character.'); continue }
    const o = entry
    if (o.id === '_meta') {
      doc.meta = {
        name: str(o.name) || fallbackName, author: str(o.author), logo: picture(o.logo), background: picture(o.background),
        almanac: httpUrl(o.almanac), hideTitle: o.hideTitle === true || undefined, bootlegger: strings(o.bootlegger)
      }
      if (strings(o.firstNight).length) doc.firstNight = strings(o.firstNight)
      if (strings(o.otherNight).length) doc.otherNight = strings(o.otherNight)
      continue
    }
    const sourceId = str(o.id) || str(o.name)
    const id = normalizeId(sourceId)
    const official = OFFICIAL_BY_ID.get(id)
    if (official && (!o.ability || str(o.ability).trim() === official.ability)) { doc.characterIds.push(id); continue }
    if (!str(o.name) && !str(o.ability)) { warnings.push(`Skipped “${sourceId || 'unnamed'}”: it has no name or ability.`); continue }
    const copy = JSON.stringify(o)
    if (seen.has(copy)) continue
    seen.add(copy)
    const team = readTeam(o.team)
    if (!team) warnings.push(`“${str(o.name) || id}” had no valid team, so it was added as a Townsfolk.`)
    const finalId = uniqueId(id || str(o.name), [...Object.keys(doc.customs), ...RESERVED_IDS])
    if (official) warnings.push(`“${str(o.name) || official.name}” differs from the official character, so it was imported as homebrew.`)
    // With duplicate ids, night orders and jinxes mean the first one.
    for (const key of [str(o.id), id]) if (key && !renamed.has(key)) renamed.set(key, finalId)
    doc.customs[finalId] = { ...newCustomCharacter(team), ...readFields(o), id: finalId, name: str(o.name) || sourceId, art: parseArt(o.image) }
    doc.characterIds.push(finalId)
  }
  doc.characterIds = [...new Set(doc.characterIds)]
  const onScript = new Set(doc.characterIds)
  const fix = (id: string): string => {
    const plain = normalizeId(id)
    return OFFICIAL_BY_ID.has(plain) && onScript.has(plain) ? plain : (renamed.get(id) ?? renamed.get(plain) ?? plain)
  }
  for (const c of Object.values(doc.customs)) c.jinxes = c.jinxes.map((j) => ({ ...j, id: fix(j.id) }))
  for (const night of ['firstNight', 'otherNight'] as const) {
    if (!doc[night]) continue
    doc[night] = doc[night].map(fix)
    // Exports always spell the order out when there is homebrew. Only keep it as a manual order if it is one.
    const ids = (d: ScriptDoc): string => nightSteps(d, night).map((s) => s.id).join()
    if (ids(doc) === ids({ ...doc, [night]: undefined })) doc[night] = undefined
  }
  if (!doc.characterIds.length) throw new Error('No characters were found in this file.')
  return { doc, warnings }
}

const readArt = (v: unknown, webOnly: boolean): CharacterArt => {
  if (!isObject(v)) return { kind: 'none' }
  if (v.kind === 'glyph' && typeof v.glyph === 'string') {
    // The colour ends up inside SVG markup.
    return { kind: 'glyph', glyph: v.glyph, ...(typeof v.color === 'string' && /^[#\w(),.% -]{1,40}$/.test(v.color) ? { color: v.color } : {}) }
  }
  if (v.kind === 'image' && !webOnly && isPicture(v.dataUrl)) return { kind: 'image', dataUrl: v.dataUrl }
  if (v.kind === 'url') {
    const urls = strings(v.urls).map(httpUrl).filter((u) => u !== undefined)
    if (urls.length) return { kind: 'url', urls }
  }
  return { kind: 'none' }
}

/**
 * parseProject for text from outside the app: checks every field's type, so a damaged or hostile project can't break
 * the views. `webOnly` is for share links: no embedded pictures, private notes or unknown fields.
 */
export const readProject = (content: string, { webOnly = false } = {}): ScriptDoc => {
  const raw = parseJson(content)
  if (!isObject(raw) || !isObject(raw.meta) || !Array.isArray(raw.characterIds)) throw new Error('This is not a Sandscript project.')
  const { meta } = raw
  const renamed = new Map<string, string>()
  const customs: ScriptDoc['customs'] = {}
  const entries = Object.entries(isObject(raw.customs) ? raw.customs : {}).filter((e): e is [string, Json] => isObject(e[1]))
  const plain = (id: string): boolean => /^[a-z0-9]{1,50}$/.test(id) && !RESERVED_IDS.includes(id)
  const kept = entries.map(([id]) => id).filter(plain)
  for (const [key, o] of entries) {
    const id = plain(key) ? key : uniqueId(key, [...kept, ...Object.keys(customs), ...RESERVED_IDS])
    if (id !== key) renamed.set(key, id)
    customs[id] = {
      ...newCustomCharacter(readTeam(o.team)), ...(webOnly ? {} : o), ...readFields(o), source: 'custom', id, name: str(o.name),
      team: readTeam(o.team) ?? 'townsfolk', art: readArt(o.art, webOnly), notes: webOnly ? '' : str(o.notes), updatedAt: num(o.updatedAt) || Date.now()
    }
  }
  // Special steps keep their names in night orders, whatever a character was called.
  const swap = (id: string): string => renamed.get(id) ?? id
  const swapStep = (id: string): string => (id in SPECIAL_STEPS ? id : swap(id))
  for (const c of Object.values(customs)) c.jinxes = c.jinxes.map((j) => ({ ...j, id: swap(j.id) }))
  const order = (v: unknown): string[] | undefined => (Array.isArray(v) ? strings(v).map(swapStep) : undefined)
  return parseProject(JSON.stringify({
    ...(webOnly ? {} : raw), version: raw.version, customs,
    characterIds: strings(raw.characterIds).map(swap).filter((id) => Object.hasOwn(customs, id) || OFFICIAL_BY_ID.has(id)),
    meta: {
      ...(webOnly ? {} : meta), name: str(meta.name), author: str(meta.author), logo: picture(meta.logo, webOnly), background: picture(meta.background, webOnly),
      almanac: httpUrl(meta.almanac), imageBaseUrl: httpUrl(meta.imageBaseUrl), hideTitle: meta.hideTitle === true || undefined, bootlegger: strings(meta.bootlegger)
    },
    firstNight: order(raw.firstNight), otherNight: order(raw.otherNight)
  }))
}
