/**
 * Hands a script to the official Script Tool, which makes the official PDF. The tool reads a script from its address:
 * JSON, gzipped, in base64, and escaped twice, exactly as its own "Copy Script Link" writes it.
 */
import type { CustomCharacter, ScriptDoc } from '@shared/types'
import { gzipSync, strToU8 } from 'fflate'
import { TEAM_INK, rasterize } from '../lib/art'
import { asset } from '../lib/platform'
import { toScriptJson } from '../lib/scriptJson'
import { GLYPHS, glyphFile } from '../studio/glyphs'
import { PUBLISHED_INKS } from '../studio/inks'

export const SCRIPT_TOOL = 'https://script.bloodontheclocktower.com/'
/** The tool's server refuses addresses somewhere above 12,000 characters. */
export const MAX_ADDRESS = 11_000

const glyphUrl = (c: CustomCharacter): string | undefined => {
  if (c.art.kind !== 'glyph') return undefined
  const { glyph: id, color = TEAM_INK[c.team] } = c.art
  const glyph = GLYPHS.find((g) => g.id === id)
  if (!glyph) return undefined
  return PUBLISHED_INKS.includes(color) ? asset(`glyphs/${id}-${color.slice(1)}.svg`) : `data:image/svg+xml,${encodeURIComponent(glyphFile(glyph, color))}`
}
const onScript = (doc: ScriptDoc): CustomCharacter[] => doc.characterIds.map((id) => doc.customs[id]).filter((c) => c !== undefined)
const toolJson = (doc: ScriptDoc, pictures: Record<string, string> = {}): string => {
  const drawn = Object.fromEntries(onScript(doc).flatMap((c) => { const url = glyphUrl(c); return url ? [[c.id, url]] : [] }))
  return JSON.stringify(toScriptJson({ ...doc, meta: { ...doc.meta, imageBaseUrl: undefined } }, { images: 'embed', embedded: { ...drawn, ...pictures } }))
}

/** Homebrew with a picture that the tool only shows once outside images are allowed in its settings. */
export const hasPictures = (doc: ScriptDoc): boolean => onScript(doc).some((c) => c.art.kind !== 'none')

/** The address that opens the script in the tool, or null when it has to go as a file: uploaded pictures don't fit in an address. */
export const scriptToolUrl = (doc: ScriptDoc): string | null => {
  if (onScript(doc).some((c) => c.art.kind === 'image')) return null
  let packed = ''
  for (const byte of gzipSync(strToU8(toolJson(doc)), { level: 9, mtime: 0 })) packed += String.fromCharCode(byte)
  const url = new URL(SCRIPT_TOOL)
  url.searchParams.set('script', encodeURIComponent(btoa(packed)))
  return url.href.length <= MAX_ADDRESS ? url.href : null
}

/** The same script as a file for the tool's upload button, with every picture inside. */
export const scriptToolFile = async (doc: ScriptDoc): Promise<string> => {
  const uploaded = onScript(doc).flatMap((c) => (c.art.kind === 'image' ? [[c, c.art.dataUrl] as const] : []))
  return toolJson(doc, Object.fromEntries(await Promise.all(uploaded.map(async ([c, dataUrl]) => {
    try { return [c.id, await rasterize(dataUrl, 512)] as const } catch { throw new Error(`The picture for ${c.name || 'an unnamed character'} couldn't be read. Choose it again in the character editor.`) }
  }))))
}
