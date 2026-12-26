/** How much of its square box a character's picture fills, so that tokens can give every drawing the same presence whatever margins it came with. */
import type { Character } from '@shared/types'
import { useSyncExternalStore } from 'react'
import { artUrl } from './art'
import OFFICIAL from './icon-bounds.json'

/** Left, top, right and bottom, as shares of the box. */
export type Bounds = [number, number, number, number]
const WHOLE: Bounds = [0, 0, 1, 1]
const measured = new Map<string, Bounds>()
const pending = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()
let version = 0

export const artBounds = (url: string): Bounds => {
  const name = /\/icons\/([\w-]+)\.webp$/.exec(url)?.[1]
  const official = name && (OFFICIAL as Record<string, number[]>)[name]
  if (official) return official.map((v) => v / 100) as Bounds
  return measured.get(url) ?? WHOLE
}

const SIDE = 128
const read = async (url: string): Promise<Bounds> => {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.referrerPolicy = 'no-referrer'
  img.src = url
  await img.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE })
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  const scale = SIDE / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
  const [w, h] = [(img.naturalWidth || 1) * scale, (img.naturalHeight || 1) * scale]
  pen.drawImage(img, (SIDE - w) / 2, (SIDE - h) / 2, w, h)
  const { data } = pen.getImageData(0, 0, SIDE, SIDE)
  let [l, t, r, b] = [SIDE, SIDE, 0, 0]
  for (let i = 0; i < SIDE * SIDE; i++) if (data[i * 4 + 3] > 64) {
    const [x, y] = [i % SIDE, Math.floor(i / SIDE)]
    l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1)
  }
  return r > l ? [l / SIDE, t / SIDE, r / SIDE, b / SIDE] : WHOLE
}

/** Measures homebrew pictures that haven't been yet. One that can't be read counts as filling its box. */
export const measureArt = async (characters: Character[]): Promise<void> => {
  await Promise.all(characters.filter((c) => c.source === 'custom' && c.art.kind !== 'none').map((c) => {
    const url = artUrl(c)
    if (!pending.has(url)) pending.set(url, read(url).catch(() => WHOLE).then((bounds) => {
      measured.set(url, bounds)
      version++
      listeners.forEach((tell) => tell())
    }))
    return Promise.race([pending.get(url), new Promise<void>((done) => setTimeout(done, 5000))])
  }))
}

const listen = (tell: () => void): (() => void) => { listeners.add(tell); return () => listeners.delete(tell) }
/** Changes when another picture has been measured. */
export const useArtMeasured = (): number => useSyncExternalStore(listen, () => version, () => 0)
