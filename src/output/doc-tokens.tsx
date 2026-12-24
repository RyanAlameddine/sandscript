/** Cut-out sheets: 45 mm character tokens, then 25 mm reminder tokens. */
import type { Character, PageSize, ScriptDoc } from '@shared/types'
import type { ReactNode } from 'react'
import { scriptCharacters } from '../lib/doc'
import { Token } from '../ui/Token'
import { lineCount } from './doc-metrics'
import { Art, pt, vars } from './doc-parts'

const CHARACTER = 45
const REMINDER = 25
const MM = 72 / 25.4

/** A reminder token face that fills its positioned parent. `size` in points. */
export const ReminderFace = ({ character, text, size }: { character: Character; text: string; size: number }): ReactNode => {
  const fit = [0.135, 0.12, 0.105, 0.092, 0.08].find((f) => lineCount(text, 'name', size * f, size * 0.8) * f * 1.08 <= 0.34 && Math.max(...text.split(/\s+/).map((w) => w.length)) * f * 0.62 <= 0.84) ?? 0.07
  return <span className="reminder" data-team={character.team}><Art character={character} size={size * 0.5} /><p style={{ fontSize: pt(size * fit) }}>{text}</p></span>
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

export const TokenPages = ({ doc, size }: { doc: ScriptDoc; size: PageSize }): ReactNode => {
  const sheets = layoutTokens(doc, size)
  const at = (s: Spot, d: number): Record<string, string> => ({ left: `${s.x}mm`, top: `${s.y}mm`, width: `${d}mm`, height: `${d}mm` })
  return (sheets.length ? sheets : [{ characters: [], reminders: [] } as Sheet]).map((sheet, i) => (
    <section key={i} className="page" data-paper="plain" style={vars({ '--pad': '12mm', '--note': '6mm' })}>
      <p className="sheet-note">{doc.meta.name.trim() || 'Untitled script'}, tokens {i + 1} of {Math.max(1, sheets.length)}. Print at 100% (actual size) so that character tokens are 45 mm across and reminders 25 mm.</p>
      {sheet.characters.map(({ c, ...s }) => <div key={c.id} className="cut" data-team={c.team} data-token={c.id} style={at(s, CHARACTER)}><Token character={c} size={(CHARACTER / 25.4) * 96} showName showAbility /></div>)}
      {sheet.reminders.map(({ c, text, ...s }, k) => <div key={k} className="cut" data-reminder={c.id} style={at(s, REMINDER)}><ReminderFace character={c} text={text} size={REMINDER * MM} /></div>)}
    </section>
  ))
}
