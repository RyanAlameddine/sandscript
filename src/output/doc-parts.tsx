/** Pieces shared by the printed documents. */
import type { Character, PageSize, ScriptDoc } from '@shared/types'
import type { CSSProperties, ReactNode } from 'react'
import { artUrl } from '../lib/art'
import { Foreground, Horizon, type Sky } from './doc-art'
import type { PaperStyle } from './doc-css'
import { PAPER, type FlowPage } from './doc-flow'
import { textWidth } from './doc-metrics'

export const pt = (n: number): string => `${Math.round(n * 100) / 100}pt`
export const vars = (o: Record<string, string>): CSSProperties => o as CSSProperties
export const displayName = (c: Character): string => c.name.trim() || 'Unnamed character'

/** Official icons carry wide margins; crop them so that every picture has the same visual size. */
export const ART_SCALE = { padded: 1.5, glyph: 1, picture: 1 }
export const Art = ({ character: c, size }: { character: Character; size: number }): ReactNode => {
  const scale = c.source === 'official' || c.art.kind === 'none' ? ART_SCALE.padded : c.art.kind === 'glyph' ? ART_SCALE.glyph : ART_SCALE.picture
  const box = `${scale * 100}%`
  const offset = `${(1 - scale) * 50}%`
  return (
    <span className="art" data-team={c.team} style={{ width: pt(size), height: pt(size) }}>
      <img src={artUrl(c)} alt="" referrerPolicy="no-referrer" style={{ width: box, height: box, left: offset, top: offset }} />
    </span>
  )
}

/** Keeps a short setup note such as [+1 Outsider] on one line. */
export const glueSetup = (text: string): string => text.replace(/\[[^\]]{1,24}\]/g, (m) => m.replace(/ /g, '\u00a0'))

/** Ability text, with the setup part in bold as on official sheets. */
export const abilityText = (text: string): ReactNode[] => glueSetup(text).split(/(\[[^\]]+\])/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))

/** Night text: *INFO TOKENS* stand out, and :reminder: becomes a small token. */
export const nightText = (text: string): ReactNode[] =>
  text.split(/(\*[^*\n]+\*|:reminder:)/).map((part, i) => {
    if (i % 2 === 0) return part
    if (part === ':reminder:') return <svg key={i} className="mark" viewBox="0 0 12 12" role="img" aria-label="reminder token"><circle cx="6" cy="6" r="5.4" fill="#f6ecd8" stroke="currentColor" strokeWidth="1" /><circle cx="6" cy="6" r="2.2" fill="currentColor" /></svg>
    return <b key={i} className="info">{part.slice(1, -1)}</b>
  })

export const PAD = 30
export const FOOT = 36
/** Multiples of 3 points are whole pixels, which keeps a hairline from showing where the sand meets the paper. */
export const mastHeight = (index: number, style: PaperStyle, compact: boolean): number =>
  index > 0 ? (style === 'parchment' ? 46 : style === 'desert' ? 57 : 39) : style === 'desert' ? (compact ? 93 : 111) : style === 'parchment' ? (compact ? 82 : 96) : compact ? 76 : 88
/** Usable height of page `index`. */
export const bodyRoom = (size: PageSize, style: PaperStyle, compact: boolean) => (index: number): number =>
  PAPER[size].h - mastHeight(index, style, compact) - 4 - FOOT

const titleSize = (title: string, width: number, max: number): number => Math.max(11, Math.min(max, (width / Math.max(1, textWidth(title, 'display', 1))) * 0.97))

interface PageProps { doc: ScriptDoc; size: PageSize; paper: PaperStyle; index: number; count: number; compact?: boolean; heading?: string; sky?: Sky; note?: string; /** Unused height to fill with scenery. */ spare?: number; style?: Record<string, string>; children: ReactNode }

export const Page = ({ doc, size, paper, index, count, compact = false, heading, sky, note, spare = 0, style, children }: PageProps): ReactNode => {
  const mast = mastHeight(index, paper, compact)
  const slim = index > 0
  const { meta } = doc
  const name = meta.name.trim() || 'Untitled script'
  const width = PAPER[size].w - PAD * 2
  const logo = meta.logo && /^(https?:|data:image\/)/i.test(meta.logo) ? meta.logo : null
  // As in the official app, "hide title" leaves room for the logo to speak for itself.
  const title = heading ?? (slim || !meta.hideTitle ? name : '')
  const by = meta.author.trim() ? `by ${meta.author.trim()}` : ''
  const line = slim ? '' : heading ? name : by
  const scenery = paper === 'desert' && spare > 90
  return (
    <section className="page" data-paper={paper} style={vars({ '--pad': pt(PAD), '--mast': pt(mast), ...style })}>
      {paper === 'desert' && <Horizon sky={sky} slim={slim} />}
      {paper === 'parchment' && <div className="frame" />}
      {scenery && <Foreground sky={sky} height={Math.min(spare + FOOT - 18, 230)} />}
      <header className={`mast ${slim ? 'mast--slim' : ''}`}>
        {logo && !slim && !heading && <img className="mast__logo" src={logo} alt="" referrerPolicy="no-referrer" />}
        <div className="mast__text">
          {title && <h1 style={{ fontSize: pt(titleSize(title, width * (paper === 'desert' ? 0.74 : 1) - (logo && !slim && !heading ? 202 : 0), slim ? 14 : compact ? 27 : 34)) }}>{title}</h1>}
          {line && <p>{line}</p>}
        </div>
      </header>
      <div className="body" style={{ height: pt(bodyRoom(size, paper, compact)(index)) }}>{children}</div>
      <footer className="foot" data-on-sand={scenery}><span>{note}</span><span>{count > 1 ? `${index + 1} of ${count}` : ''}</span></footer>
    </section>
  )
}

/** Shares spare height between rows (up to `cap` each) and reports what remains. */
export const spread = (page: FlowPage, cap: number): { extra: number; spare: number } => {
  const gaps = page.blocks.reduce((n, b) => n + (b.stretch ?? 0), 0) + (page.blocks.length - 1) * 1.6
  const room = Math.max(0, page.left - 3)
  const extra = gaps > 0 ? Math.min(cap, room / gaps) : 0
  return { extra, spare: room - extra * gaps }
}
