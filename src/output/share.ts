/** Shareable links: the whole script, compressed into the URL fragment, so nothing is uploaded anywhere. */
import type { CustomCharacter, ScriptDoc } from '@shared/types'
import { Inflate, deflateSync, strFromU8, strToU8 } from 'fflate'
import { httpUrl, readProject } from '../lib/scriptJson'

const LONG_LINK = 8000
/** Far above any real script; stops a small link from unpacking into gigabytes. */
const MAX_LINK = 400_000
const MAX_TEXT = 2_000_000
const DAMAGED = 'This share link is damaged or incomplete. Ask for the link again, or for the script file.'

/** Drops whatever equals the default, since readProject puts defaults back. */
const compact = (o: object): object =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== 0 && v !== false && !(Array.isArray(v) && !v.length)))

const compactCustom = (c: CustomCharacter): object => {
  const { id: _id, source: _source, notes: _notes, updatedAt: _updatedAt, art, ...rest } = c
  return compact({ ...rest, art: art.kind === 'glyph' || art.kind === 'url' ? art : undefined })
}

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromBase64Url = (text: string): Uint8Array => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

/** Unpacks in small steps, so the size limit applies before the memory is used. */
const inflate = (packed: Uint8Array): string => {
  const parts: Uint8Array[] = []
  let size = 0
  const stream = new Inflate((part) => {
    size += part.length
    if (size > MAX_TEXT) throw new Error('too large')
    parts.push(part)
  })
  const step = 512
  for (let at = 0; at < packed.length; at += step) stream.push(packed.subarray(at, at + step), at + step >= packed.length)
  const all = new Uint8Array(size)
  let at = 0
  for (const part of parts) { all.set(part, at); at += part.length }
  return strFromU8(all)
}

/** Leaves out private notes, homebrew that isn't on the script, and pictures that exist only in this browser. */
export const createShareLink = (doc: ScriptDoc): { url: string; warnings: string[] } => {
  const warnings: string[] = []
  const customs = doc.characterIds.map((id) => doc.customs[id]).filter((c) => c !== undefined)
  const pictures = customs.filter((c) => c.art.kind === 'image').length + [doc.meta.logo, doc.meta.background].filter((u) => u?.startsWith('data:')).length
  if (pictures) warnings.push(`${pictures === 1 ? '1 uploaded picture is' : `${pictures} uploaded pictures are`} too big for a link and will be missing. Send the project file to include ${pictures === 1 ? 'it' : 'them'}.`)
  const { meta } = doc
  const data = {
    version: 1,
    meta: compact({ ...meta, logo: httpUrl(meta.logo), background: httpUrl(meta.background), almanac: httpUrl(meta.almanac), imageBaseUrl: httpUrl(meta.imageBaseUrl) }),
    characterIds: doc.characterIds,
    customs: Object.fromEntries(customs.map((c) => [c.id, compactCustom(c)])),
    firstNight: doc.firstNight, otherNight: doc.otherNight
  }
  const url = `${location.href.split('#')[0]}#s=${toBase64Url(deflateSync(strToU8(JSON.stringify(data)), { level: 9 }))}`
  if (url.length > LONG_LINK) warnings.push(`This link is ${url.length.toLocaleString('en')} characters long, and some chat apps cut long links short. The project file is safer.`)
  return { url, warnings }
}

/** The script in the current URL's fragment, if any. Throws a readable Error if the link is damaged. */
export const readShareLink = (hash: string): ScriptDoc | null => {
  const packed = /^#?s=(.*)$/s.exec(hash)?.[1]
  if (packed === undefined) return null
  if (packed.length > MAX_LINK) throw new Error(DAMAGED)
  let text: string
  try { text = inflate(fromBase64Url(packed.trim())) } catch { throw new Error(DAMAGED) }
  try { return readProject(text, { webOnly: true }) } catch (e) {
    throw e instanceof Error && e.message.includes('newer version') ? e : new Error(DAMAGED)
  }
}
