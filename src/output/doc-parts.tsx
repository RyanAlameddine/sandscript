/** Pieces shared by the printed documents. */
import type { Character, PageSize, ScriptDoc, Team } from '@shared/types'
import type { CSSProperties, ReactNode } from 'react'
import { artUrl } from '../lib/art'
import { TEAM_INFO } from '../lib/data'
import { Lace } from './doc-art'
import { PAPER } from './doc-flow'
import { textWidth } from './doc-metrics'
import { CORNERS } from './fancy-foliage'
import { FANCY_THEMES } from './fancy-themes'
import type { SheetLook } from './official'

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
    if (part === ':reminder:') return <svg key={i} className="mark" viewBox="0 0 12 12" role="img" aria-label="reminder token"><circle cx="6" cy="6" r="5.6" fill="#3d2367" /><circle cx="6" cy="6" r="2" fill="#fff" /></svg>
    return <b key={i} className="info">{part.slice(1, -1)}</b>
  })

/** Page geometry in points: the edge that carries the team name, the other edge, the space between the columns, and the bands at head and foot. */
const OUTER = 52
const INNER = 36
const GUTTER = 26
const HEAD = 52
const FOOT = 66
const MAST = 70
export const columnWidth = (size: PageSize): number => (PAPER[size].w - OUTER - INNER - GUTTER) / 2
/** Usable height of a column on page `index`. The first page also carries the title. */
export const columnRoom = (size: PageSize, index: number): number => PAPER[size].h - HEAD - FOOT - (index ? 0 : MAST)

/** What a look changes, as the printed editions change it: paper tint, title colour and the drawing in a spare corner. Classic is plain, for the printer's sake. */
const dress = (look: SheetLook): Record<string, string> => {
  if (look === 'classic') return {}
  const theme = FANCY_THEMES[look]
  return { '--paper': theme.paper, '--title': theme.title[0] }
}

/** The edition's drawing for a lower corner. The plants of Trouble Brewing grow from the far end of their strip, so they change sides to grow from the page's edge. */
const corner = (look: Exclude<SheetLook, 'classic'>, side: 'left' | 'right'): string => {
  const { art } = FANCY_THEMES[look]
  return CORNERS[art]()[art === 'brewing' && side === 'left' ? 'right' : art === 'brewing' ? 'left' : side]
}

interface PageProps { doc: ScriptDoc; size: PageSize; look: SheetLook; index: number; count: number; /** Teams on this page, for its edge. */ teams: Team[]; /** Room for the edition's drawing under the outer column. */ spare?: boolean; children: ReactNode }

/** An almanac page as printed: lace at head and foot, the team down the outer edge, two columns, and the page number in a diamond. */
export const Page = ({ doc, size, look, index, count, teams, spare = false, children }: PageProps): ReactNode => {
  const name = doc.meta.name.trim() || 'Untitled script'
  const author = doc.meta.author.trim()
  const side = index % 2 ? 'left' : 'right'
  const label = teams.map((t) => TEAM_INFO[t].plural).join(' · ')
  return (
    <section className="page" data-look={look} data-side={side} data-team={teams[0]} style={vars({ '--outer': pt(OUTER), '--inner': pt(INNER), '--gutter': pt(GUTTER), '--head': pt(HEAD + (index ? 0 : MAST)), '--foot': pt(FOOT), ...dress(look) })}>
      <Lace /><Lace foot />
      {spare && look !== 'classic' && <div className="corner" aria-hidden="true" dangerouslySetInnerHTML={{ __html: corner(look, side) }} />}
      {index === 0 && <header className="mast" style={{ height: pt(MAST) }}><h1 style={{ fontSize: pt(Math.min(31, ((PAPER[size].w - OUTER * 2 - 12) / textWidth(name, 'logo', 1)) * 0.96)) }}>{name}</h1><p>Almanac{author ? ` · by ${author}` : ''}</p></header>}
      {label && <p className="edge" style={{ fontSize: pt(Math.min(13, (columnRoom(size, index) - 150) / (label.length * 1.24))) }}>{[...label].map((ch, i) => <span key={i}>{ch === ' ' ? '\u00a0' : ch}</span>)}</p>}
      <div className="body">{children}</div>
      <footer className="foot">{count > 1 && <b><i>{index + 1}</i></b>}<span>{name}</span></footer>
    </section>
  )
}
