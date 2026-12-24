import type { Character } from '@shared/types'
import { memo, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { artUrl, genericArt } from '../lib/art'
import { isWaking } from '../lib/data'
import { NAME_RADIUS, layoutAbility, nameSize } from '../studio/tokenLayout'

export interface TokenProps { character: Character; size?: number; /** Curved name along the bottom edge. */ showName?: boolean; /** Tiny ability text around the top (large sizes and print). */ showAbility?: boolean; className?: string }

/** Colours carry literal fallbacks: tokens are also rendered to print HTML that has no app CSS. */
const FACE = 'var(--token-face, #f6ecd8)'
const EDGE = 'var(--token-edge, #bda67c)'
const INK = 'var(--token-ink, #2b2118)'

const noSubscription = (): (() => void) => () => {}
/** Lazy in the app; eager in static HTML, so that no picture is missing when it prints. */
const useLazy = (): boolean => useSyncExternalStore(noSubscription, () => true, () => false)

/** Official icons (and the generic ones) have wide margins built in; glyphs and uploads fill their box. */
const artScale = (c: Character, failed: boolean): number =>
  failed || c.source === 'official' || c.art.kind === 'none' ? 1.54 : c.art.kind === 'glyph' ? 1 : 1.12

const LEAF = 'M0 9C-6 4-6-4 0-10 6-4 6 4 0 9Z'
const FLOWER = 'M0-1.6C-3.6-4.4-3-8.4 0-10 3-8.4 3.6-4.4 0-1.6Z'

/** A round character token. Hides whatever would turn to mush at its size. */
export const Token = memo(({ character: c, size = 72, showName = false, showAbility = false, className }: TokenProps): ReactNode => {
  // Path ids also carry their radius: separately rendered static tokens share one useId sequence.
  const uid = `t${useId().replace(/\W/g, '')}`
  const lazy = useLazy()
  const url = artUrl(c) || genericArt(c.team)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const failed = failedUrl === url

  const name = showName && size >= 60 ? c.name.trim() : ''
  const ability = showAbility && size >= 150 ? layoutAbility(c.ability) : null
  const marks = size >= 110
  const setup = c.setup && size >= 60

  // The art sits in the space the text leaves free.
  const top = ability ? 100 - ability.inner + 9 : name ? 27 : 26
  const bottom = name ? (setup ? 150 : 157) : setup ? 168 : ability ? 172 : 174
  const center = (top + bottom) / 2
  const art = Math.min(bottom - top, 148) * artScale(c, failed)
  const box: CSSProperties = { position: 'absolute', left: `${50 - art / 4}%`, top: `${(center - art / 2) / 2}%`, width: `${art / 2}%`, height: `${art / 2}%`, maxWidth: 'none', objectFit: 'contain' }

  return (
    <span className={className} style={{ position: 'relative', display: 'inline-block', flex: 'none', width: size, height: size, borderRadius: '50%', overflow: 'hidden', verticalAlign: 'middle', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ display: 'block' }} aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}s`}><stop offset=".72" stopColor={EDGE} stopOpacity="0" /><stop offset="1" stopColor={EDGE} stopOpacity=".38" /></radialGradient>
          {name && <path id={`${uid}n`} d={`M${100 - NAME_RADIUS} 100A${NAME_RADIUS} ${NAME_RADIUS} 0 0 0 ${100 + NAME_RADIUS} 100`} />}
          {ability?.lines.map((l, i) => <path key={i} id={`${uid}a${Math.round(l.radius * 100)}`} d={`M${100 - l.radius} 100A${l.radius} ${l.radius} 0 0 1 ${100 + l.radius} 100`} />)}
        </defs>
        <circle cx="100" cy="100" r="99" fill={FACE} />
        <circle cx="100" cy="100" r="99" fill={`url(#${uid}s)`} />
        <circle cx="100" cy="100" r="98" fill="none" stroke={EDGE} strokeWidth={size < 60 ? 5 : 3} />
        {name && <text fill={INK} textAnchor="middle" style={{ fontFamily: "'Forum', Georgia, serif", fontSize: nameSize(name), letterSpacing: '.02em' }}><textPath href={`#${uid}n`} startOffset="50%">{name}</textPath></text>}
        {ability?.lines.map((l, i) => (
          <text key={i} fill={INK} textAnchor="middle" style={{ fontFamily: "'Jost', 'Segoe UI', sans-serif", fontWeight: 500, fontSize: ability.size }}><textPath href={`#${uid}a${Math.round(l.radius * 100)}`} startOffset="50%">{l.text}</textPath></text>
        ))}
        {marks && isWaking(c, 'firstNight') && <path d={LEAF} fill={INK} opacity=".55" transform="translate(12 104) rotate(-4) scale(.62)" />}
        {marks && isWaking(c, 'otherNight') && <path d={LEAF} fill={INK} opacity=".55" transform="translate(188 104) rotate(4) scale(.62)" />}
      </svg>
      <img src={failed ? genericArt(c.team) : url} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" draggable={false} style={box} onError={() => setFailedUrl(url)} />
      {setup && (
        <svg viewBox="-11 -11 22 22" aria-hidden="true" style={{ position: 'absolute', left: '46%', width: '8%', height: '8%', top: name ? '75%' : '87%' }}>
          {[0, 72, 144, 216, 288].map((r) => <path key={r} d={FLOWER} fill="#8a3b12" transform={`rotate(${r})`} />)}
        </svg>
      )}
    </span>
  )
})
Token.displayName = 'Token'
