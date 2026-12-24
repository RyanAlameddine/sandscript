/** What the export dialog writes, without any UI. */
import type { CustomCharacter, ScriptDoc } from '@shared/types'
import { artUrl, rasterize } from '../lib/art'
import { download, downloadZip, safeName } from '../lib/platform'
import { iconFileName, toScriptJson } from '../lib/scriptJson'
import { buildDocument, documentToPngs, type DocumentOptions } from './documents'

/** What to do with pictures that exist only in this browser. */
export type IconChoice = 'none' | 'host' | 'embed'

/** Homebrew on the script whose picture has no web address of its own. */
export const localIcons = (doc: ScriptDoc): CustomCharacter[] =>
  doc.characterIds.map((id) => doc.customs[id]).filter((c) => c?.art.kind === 'glyph' || c?.art.kind === 'image')

export const fileBase = (doc: ScriptDoc): string => doc.meta.name.trim() || 'Untitled script'

const rasterizeIcons = async (doc: ScriptDoc, size: number): Promise<Record<string, string>> =>
  Object.fromEntries(await Promise.all(localIcons(doc).map(async (c) => {
    try { return [c.id, await rasterize(artUrl(c), size)] as const } catch { throw new Error(`The picture for ${c.name || 'an unnamed character'} couldn't be read. Choose it again in the character editor.`) }
  })))

/** Official script JSON as text. The icon folder is only used when the choice is to host icons. */
export const scriptJsonText = async (doc: ScriptDoc, icons: IconChoice): Promise<string> => {
  const source = icons === 'host' ? doc : { ...doc, meta: { ...doc.meta, imageBaseUrl: undefined } }
  const embedded = icons === 'embed' ? await rasterizeIcons(doc, 256) : undefined
  return JSON.stringify(toScriptJson(source, embedded ? { images: 'embed', embedded } : {}), null, 2)
}

/** A zip of <id>.png files plus the script JSON. */
export const downloadIconPack = async (doc: ScriptDoc): Promise<void> => {
  const icons = await rasterizeIcons(doc, 512)
  downloadZip(`${fileBase(doc)} icons.zip`, {
    ...Object.fromEntries(Object.entries(icons).map(([id, data]) => [iconFileName(id), data])),
    [`${safeName(fileBase(doc))}.json`]: await scriptJsonText(doc, 'host')
  })
}

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })

/** One PNG, or a zip when the sheet runs to several pages. */
export const downloadSheetPng = async (doc: ScriptDoc, options: DocumentOptions): Promise<void> => {
  const pages = await documentToPngs(buildDocument(doc, 'sheet', options), options.pageSize)
  if (!pages.length) throw new Error('The sheet came out empty.')
  if (pages.length === 1) return download(`${fileBase(doc)}.png`, pages[0])
  const files = await Promise.all(pages.map(async (page, i) => [`${safeName(fileBase(doc))} ${i + 1}.png`, await toDataUrl(page)] as const))
  downloadZip(`${fileBase(doc)} pictures.zip`, Object.fromEntries(files))
}
