import type { Character } from '@shared/types'
import { memo, useEffect, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { artUrl, genericArt } from '../lib/art'
import { artBounds, measureArt, useArtMeasured } from '../lib/artBounds'
import { isWaking } from '../lib/data'
import { NAME_RADIUS, NAME_SPACING, TOKEN_FONTS, layoutAbility, nameReach, nameSize, tokenName } from '../studio/tokenLayout'
import { FACES, FACE_SMALL, FLOWER, leaves, type TokenEdition } from './tokenArt'

export interface TokenProps { character: Character; size?: number; /** Name in capitals along the foot. */ showName?: boolean; /** Ability text above the art (large sizes and print). */ showAbility?: boolean; /** Whose paper and leaves to use, if not the character's own. */ edition?: TokenEdition; className?: string }

/** Colours carry literal fallbacks: tokens are also rendered to print HTML that has no app CSS. */
const FACE = 'var(--token-face, #e6d9bf)'
const INK = 'var(--token-ink, #262a30)'
const TEXT = 'var(--token-text, #4a4849)'

const noSubscription = (): (() => void) => () => {}
/** Lazy in the app; eager in static HTML, so that no picture is missing when it prints. */
const useLazy = (): boolean => useSyncExternalStore(noSubscription, () => true, () => false)

export const absolute = (url: string): string => (typeof document === 'undefined' ? url : new URL(url, document.baseURI).href)

/** Pale dots mark the edition on the printed tokens: one for Trouble Brewing, two for Bad Moon Rising, three for Sects & Violets. A homebrew script would be the next. */
export const editionDots = (c: Character): number => (c.source === 'custom' ? 4 : c.edition === 'bmr' ? 2 : c.edition === 'snv' ? 3 : c.edition === 'tb' ? 1 : 0)

/** A point on the token, in degrees from its foot towards the right. */
const at = (degrees: number, radius: number): [number, number] => [100 + radius * Math.sin((degrees * Math.PI) / 180), 100 + radius * Math.cos((degrees * Math.PI) / 180)]

/** The name's inner edge: pictures stay inside this circle. */
const NAME_TOP = 69.5
/** The largest picture box whose drawing fits between `top` and the name, and where to put it. */
export const placeArt = ([l, t, r, b]: [number, number, number, number], top: number, radius: number, widest: number, tallest: number): { box: number; left: number; top: number } => {
  const [w, h] = [Math.max(r - l, 0.05), Math.max(b - t, 0.05)]
  // Drawings rarely reach the corners of their bounds, so those may cross the circle a little.
  const foot = (box: number): number => 100 + Math.sqrt(Math.max(0, radius ** 2 - (w * box * 0.46) ** 2))
  let box = Math.min(widest / w, tallest / h)
  while (box > 20 && foot(box) - h * box < top) box -= 0.5
  const spare = foot(box) - h * box - top
  // Sits nearer the name than the text, as in print.
  return { box, left: 100 - (l + w / 2) * box, top: top + spare * 0.5 - t * box }
}

/** A round character token, laid out like the printed ones. Hides whatever would turn to mush at its size. */
export const Token = memo(({ character: c, size = 72, showName = false, showAbility = false, edition, className }: TokenProps): ReactNode => {
  // Separately rendered static tokens share one useId sequence; ids only name what is the same in each.
  const uid = `t${useId().replace(/\W/g, '')}`
  const lazy = useLazy()
  useArtMeasured()
  useEffect(() => { void measureArt([c]) }, [c])
  const url = artUrl(c) || genericArt(c.team)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const shown = failedUrl === url ? genericArt(c.team) : url

  const name = showName && size >= 60 ? tokenName(c.name) : ''
  const ability = showAbility && size >= 150 ? layoutAbility(c.ability) : null
  const fine = size >= 100
  const setup = c.setup && size >= 60
  const reach = name ? nameReach(name, setup) : 0
  // Beside the flower a long name slides to the left.
  const slide = setup ? Math.max(0, reach - 41) : 0
  const reminders = fine ? [...c.reminders, ...(c.remindersGlobal ?? [])].filter((r) => r.trim()).length : 0
  const printed = edition ?? (c.edition === 'bmr' || c.edition === 'snv' ? c.edition : 'tb')
  const painted = [...(fine ? leaves(printed, reminders, isWaking(c, 'firstNight'), isWaking(c, 'otherNight')) : []), ...(setup ? [FLOWER] : [])]
  const dots = fine && name && reach + slide < 72 ? Array.from({ length: editionDots(c) }, (_, i) => 5.5 + i * 4.5).filter((d) => reach + slide + d < 84).flatMap((d) => (setup ? [-reach - slide - d] : [-reach - d, reach + d])) : []

  // The drawing itself, not its box, fills the space the text leaves free.
  const art = placeArt(artBounds(shown), ability ? ability.bottom + 3.5 : name ? (fine ? 34 : 28) : 24, name ? NAME_TOP : 78, name ? 112 : 128, name ? 96 : 128)
  const box: CSSProperties = { position: 'absolute', left: `${art.left / 2}%`, top: `${art.top / 2}%`, width: `${art.box / 2}%`, height: `${art.box / 2}%`, maxWidth: 'none', objectFit: 'contain' }

  // [Setup text] is bold, also where it runs over a line.
  let bold = false
  const parts = (line: string): ReactNode[] => line.split(/(?=\[)|(?<=\])/).map((part, i) => {
    const heavy = bold || part.startsWith('[')
    bold = heavy && !part.endsWith(']')
    return heavy ? <tspan key={i} fontWeight="700" fill={INK}>{part}</tspan> : part
  })

  return (
    <span className={className} style={{ position: 'relative', display: 'inline-block', flex: 'none', width: size, height: size, borderRadius: '50%', overflow: 'hidden', verticalAlign: 'middle', background: FACE, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <img src={absolute(fine ? FACES[printed] : FACE_SMALL)} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none' }} />
      {painted.map((p, i) => <img key={i} src={absolute(p.src)} alt="" draggable={false} style={{ position: 'absolute', left: `${((p.x - p.width / 2) / 2).toFixed(2)}%`, top: `${(p.y / 2).toFixed(2)}%`, width: `${p.width / 2}%`, height: `${p.height / 2}%`, maxWidth: 'none', transformOrigin: '50% 0', transform: `rotate(${p.turn}deg)${p.mirror ? ' scaleX(-1)' : ''}` }} />)}
      {(name || ability) && (
        <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ position: 'absolute', inset: 0, display: 'block' }} aria-hidden="true">
          {name && <defs><path id={`${uid}n`} d={`M${100 - NAME_RADIUS} 100A${NAME_RADIUS} ${NAME_RADIUS} 0 0 0 ${100 + NAME_RADIUS} 100`} /></defs>}
          {dots.map((d) => { const [x, y] = at(d, NAME_RADIUS - 4.5); return <circle key={d} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.8" fill="#fbf6ea" opacity=".85" /> })}
          {name && <text fill={INK} stroke={INK} strokeWidth=".35" textAnchor="middle" transform={slide ? `rotate(${slide.toFixed(1)} 100 100)` : undefined} style={{ fontFamily: TOKEN_FONTS.name, fontSize: nameSize(name, setup), letterSpacing: `${NAME_SPACING}em` }}><textPath href={`#${uid}n`} startOffset="50%">{name}</textPath></text>}
          {ability?.lines.map((l, i) => <text key={i} x="100" y={l.y} fill={TEXT} textAnchor="middle" style={{ fontFamily: TOKEN_FONTS.ability, fontSize: ability.size }}>{parts(l.text)}</text>)}
        </svg>
      )}
      <img src={shown} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" draggable={false} style={box} onError={() => setFailedUrl(url)} />
    </span>
  )
})
