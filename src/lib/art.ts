/** Resolves a character to an <img src>. Synchronous, and valid in both the app and print documents. */
import type { Character, CustomCharacter, Team } from '@shared/types'
import { GLYPHS } from '../studio/glyphs'
import { TEAM_INK } from '../studio/inks'
import { asset } from './platform'

export { TEAM_INK }
const NEUTRAL: Team[] = ['traveller', 'fabled', 'loric']
const GOOD: Team[] = ['townsfolk', 'outsider']

export const officialArt = (id: string, team: Team): string =>
  asset(`icons/${id}${NEUTRAL.includes(team) ? '' : GOOD.includes(team) ? '_g' : '_e'}.webp`)

export const genericArt = (team: Team): string => asset(`icons/${team}.webp`)

export const glyphArt = (glyphId: string, color: string): string | null => {
  const glyph = GLYPHS.find((g) => g.id === glyphId)
  if (!glyph) return null
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512" color="${color}" fill="currentColor">${glyph.body}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const artUrl = (c: Character): string => {
  if (c.source === 'official') return officialArt(c.id, c.team)
  return customArt(c) ?? genericArt(c.team)
}

const customArt = (c: CustomCharacter): string | null => {
  switch (c.art.kind) {
    case 'glyph': return glyphArt(c.art.glyph, c.art.color ?? TEAM_INK[c.team])
    case 'image': return c.art.dataUrl
    case 'url': return c.art.urls[0] ?? null
    case 'none': return null
  }
}

/** Draws any art URL onto a transparent square and returns a PNG data URL. */
export const rasterize = async (url: string, size = 512): Promise<string> => {
  const blob = await (await fetch(url)).blob()
  const local = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = local
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const scale = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size))
    const w = (img.naturalWidth || size) * scale
    const h = (img.naturalHeight || size) * scale
    canvas.getContext('2d')!.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(local)
  }
}
