/** Cut-out sheets: 45 mm character tokens, then 25 mm reminder tokens. */
import type { Character, PageSize, ScriptDoc } from '@shared/types'
import type { ReactNode } from 'react'
import { artUrl } from '../lib/art'
import { artBounds } from '../lib/artBounds'
import { scriptCharacters } from '../lib/doc'
import { Token, absolute, editionDots, placeArt } from '../ui/Token'
import FACE from '../ui/token-reminder.webp'
import { TOKEN_FONTS, textWidth } from '../studio/tokenLayout'
import type { SheetLook } from './official'
import { vars } from './doc-parts'

const CHARACTER = 45
const REMINDER = 25

const REMINDER_RADIUS = 38
/** Size and lines of a reminder's text, in a 100x100 box: one arc along the foot, or two for a long one. */
const fitReminder = (text: string): { size: number; lines: string[] } => {
  const width = (t: string): number => textWidth(t, 'ability') + t.length * 0.03 || 1
  const one = Math.min(13, (REMINDER_RADIUS * 3.6) / width(text))
  const words = text.split(/\s+/)
  if (one >= 9 || words.length < 2) return { size: Math.max(one, 4), lines: [text] }
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  const [upper, lower] = halves.reduce((best, h) => (Math.max(...h.map(width)) < Math.max(...best.map(width)) ? h : best))
  for (let size = 10.5; size > 5; size -= 0.25) if (width(lower) * size <= REMINDER_RADIUS * 3.3 && width(upper) * size <= (REMINDER_RADIUS - size) * 2.9) return { size, lines: [upper, lower] }
  return { size: 5, lines: [upper, lower] }
}
/** A reminder token that fills its positioned parent: the character's icon over white text on purple, as printed. */
export const ReminderFace = ({ character, text }: { character: Character; text: string }): ReactNode => {
  const { size: type, lines } = fitReminder(text.trim())
  const radii = lines.map((_, i) => REMINDER_RADIUS - (lines.length - 1 - i) * type * 1.04)
  const dots = editionDots(character)
  const url = artUrl(character)
  const art = placeArt(artBounds(url), 27, (radii[0] - type * 0.72) * 2 - 1, 96, 88)
  return (
    <span className="reminder" data-team={character.team}>
      <img className="reminder__face" src={absolute(FACE)} alt="" />
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>{radii.map((r) => <path key={r} id={`reminder-arc${Math.round(r * 100)}`} d={`M${50 - r * 0.94} ${50 - r * 0.342}A${r} ${r} 0 1 0 ${50 + r * 0.94} ${50 - r * 0.342}`} />)}</defs>
        {Array.from({ length: dots }, (_, i) => <circle key={i} cx={50 + (i - (dots - 1) / 2) * 5} cy={8.5 + Math.abs(i - (dots - 1) / 2) * 0.35} r="1.15" fill="#d9c9ea" opacity=".85" />)}
        {lines.map((line, i) => <text key={i} fill="#fbf7ff" textAnchor="middle" style={{ fontFamily: TOKEN_FONTS.ability, fontWeight: 700, fontSize: type, letterSpacing: '.03em' }}><textPath href={`#reminder-arc${Math.round(radii[i] * 100)}`} startOffset="50%">{line}</textPath></text>)}
      </svg>
      <img src={url} alt="" referrerPolicy="no-referrer" style={{ left: `${art.left / 2}%`, top: `${art.top / 2}%`, width: `${art.box / 2}%`, height: `${art.box / 2}%` }} />
    </span>
  )
}

interface Spot { x: number; y: number }
interface Sheet { characters: (Spot & { c: Character })[]; reminders: (Spot & { c: Character; text: string })[] }

export const layoutTokens = (doc: ScriptDoc, size: PageSize): Sheet[] => {
  const paper = size === 'A4' ? { w: 210, h: 297 } : { w: 215.9, h: 279.4 }
  const characters = scriptCharacters(doc)
  const reminders = characters.flatMap((c) => [...c.reminders, ...(c.remindersGlobal ?? [])].map((r) => r.trim()).filter(Boolean).map((text) => ({ c, text })))
  const top = 11
  const bottom = paper.h - 6
  const gap = 1.5
  const sheets: Sheet[] = []
  let y = Infinity
  const place = <T,>(items: T[], d: number, put: (sheet: Sheet, item: T, spot: Spot) => void): void => {
    const perRow = Math.floor((paper.w - 14 + gap) / (d + gap))
    const x0 = (paper.w - perRow * d - (perRow - 1) * gap) / 2
    for (let i = 0; i < items.length; i += perRow) {
      if (y + d > bottom) { sheets.push({ characters: [], reminders: [] }); y = top }
      items.slice(i, i + perRow).forEach((item, k) => put(sheets[sheets.length - 1], item, { x: x0 + k * (d + gap), y }))
      y += d + gap
    }
  }
  place(characters, CHARACTER, (s, c, spot) => s.characters.push({ ...spot, c }))
  y += 3
  place(reminders, REMINDER, (s, r, spot) => s.reminders.push({ ...spot, ...r }))
  return sheets
}

/** The printed editions share one token design and differ in their leaves; so do the looks. */
export const TokenPages = ({ doc, size, look }: { doc: ScriptDoc; size: PageSize; look: SheetLook }): ReactNode => {
  const sheets = layoutTokens(doc, size)
  const at = (s: Spot, d: number): Record<string, string> => ({ left: `${s.x}mm`, top: `${s.y}mm`, width: `${d}mm`, height: `${d}mm` })
  return (sheets.length ? sheets : [{ characters: [], reminders: [] } as Sheet]).map((sheet, i) => (
    <section key={i} className="page" style={vars({ '--pad': '12mm', '--note': '6mm' })}>
      <p className="sheet-note">{doc.meta.name.trim() || 'Untitled script'}, tokens {i + 1} of {Math.max(1, sheets.length)}. Print at 100% (actual size) so that character tokens are 45 mm across and reminders 25 mm.</p>
      {sheet.characters.map(({ c, ...s }) => <div key={c.id} className="cut" data-team={c.team} data-token={c.id} style={at(s, CHARACTER)}><Token character={c} size={(CHARACTER / 25.4) * 96} showName showAbility edition={look === 'dune' ? 'dune' : undefined} /></div>)}
      {sheet.reminders.map(({ c, text, ...s }, k) => <div key={k} className="cut" data-reminder={c.id} style={at(s, REMINDER)}><ReminderFace character={c} text={text} /></div>)}
    </section>
  ))
}
