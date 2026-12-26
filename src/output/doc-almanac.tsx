/** Every homebrew character set out as in a printed almanac, for players who meet them for the first time. */
import type { CustomCharacter, PageSize, ScriptDoc, Team } from '@shared/types'
import type { ReactNode } from 'react'
import { activeJinxes, getCharacter, scriptCharacters } from '../lib/doc'
import { Flourish } from './doc-art'
import { flow, type Block } from './doc-flow'
import { lineCount, measuredNight, type Face } from './doc-metrics'
import { Art, Page, abilityText, columnRoom, columnWidth, displayName, glueSetup, nightText, pt } from './doc-parts'
import { ReminderFace } from './doc-tokens'
import { lettered } from '../studio/tokenLayout'
import type { SheetLook } from './official'

const ICON = 54
const CHIP = 36
const B = 9.2
const LINE = 12.2
const HEADING = 16
/** Space between the parts of an entry, and between two entries in a column. */
const BETWEEN = 5
const APART = 26

export const homebrewOf = (doc: ScriptDoc): CustomCharacter[] => scriptCharacters(doc).filter((c): c is CustomCharacter => c.source === 'custom')

interface Part { key: string; h: number; node: ReactNode }

/** `notes` are private and deliberately absent here. */
const entryParts = (doc: ScriptDoc, c: CustomCharacter, width: number): Part[] => {
  const height = (text: string, face: Face, size: number, line: number, w = width): number => (text ? lineCount(text, face, size, w) * line : 0)
  const ability = c.ability.trim()
  const flavor = c.flavor?.trim() ?? ''
  const parts: Part[] = [{
    key: 'head',
    h: ICON + 3 + height(lettered(displayName(c)), 'title', 16.5, 18) + (ability ? 2 + height(glueSetup(ability), 'sans', 8.5, 11, width * 0.88) : 0) + 14 + (flavor ? height(`“${flavor}”`, 'italic', 9, 11.8, width * 0.86) : 0),
    node: (
      <header className="entry__head">
        <Art character={c} size={ICON} />
        <h2>{lettered(displayName(c))}</h2>
        {ability && <p className="entry__ability">{abilityText(ability)}</p>}
        <Flourish />
        {flavor && <p className="entry__flavor">“{flavor}”</p>}
      </header>
    )
  }]
  const part = (key: string, title: string, h: number, node: ReactNode): void => { if (h) parts.push({ key, h: (title ? HEADING : 0) + h, node: <>{title && <h3>{title}</h3>}{node}</> }) }

  // The same text on every night is said once.
  const first = c.firstNight > 0 ? (c.firstNightReminder ?? '').trim() : ''
  const other = c.otherNight > 0 ? (c.otherNightReminder ?? '').trim() : ''
  const nights = (first && first === other ? [['Every night.', first]] : [['The first night.', first], ['Other nights.', other]]).filter(([, text]) => text)
  nights.forEach(([when, text], i) => part(`night${i}`, i ? '' : 'How to run', height(`${when.toUpperCase()} ${measuredNight(text)}`, 'serif', B, LINE), <p className="copy"><b className="info">{when}</b> {nightText(text)}</p>))

  const reminders = [...c.reminders, ...(c.remindersGlobal ?? [])].filter((r) => r.trim())
  const perRow = Math.floor((width + 5) / (CHIP + 5))
  part('reminders', reminders.length === 1 ? 'Reminder' : 'Reminders', reminders.length ? Math.ceil(reminders.length / perRow) * (CHIP + 5) - 3 : 0,
    <div className="chips">{reminders.map((r, i) => <span key={i} style={{ width: pt(CHIP), height: pt(CHIP) }}><ReminderFace character={c} text={r} /></span>)}</div>)

  const own = c.jinxes.flatMap((j) => { const other = getCharacter(doc, j.id); return other && j.reason.trim() ? [{ other, reason: j.reason.trim() }] : [] })
  for (const j of activeJinxes(doc)) {
    const other = j.a.id === c.id ? j.b : j.b.id === c.id ? j.a : null
    if (other && !own.some((o) => o.other.id === other.id)) own.push({ other, reason: j.reason })
  }
  own.forEach(({ other, reason }, i) => part(`jinx${i}`, i ? '' : own.length === 1 ? 'Jinx' : 'Jinxes', Math.max(22, height(`${displayName(other).toUpperCase()}: ${reason}`, 'serif', B, LINE, width - 28)),
    <div className="pair"><Art character={other} size={22} /><p className="copy"><b className="info">{displayName(other)}:</b> {reason}</p></div>))
  return parts
}

/** An entry stays whole where a column can hold it; a longer one breaks between its parts. */
const entry = (c: CustomCharacter, parts: Part[], column: number, piece = 0): Block => {
  const h = parts.reduce((n, p) => n + p.h, 0) + (parts.length - 1) * BETWEEN
  return {
    key: `${c.id}+${piece}`, h,
    render: () => <article key={`${c.id}+${piece}`} className="entry" data-team={c.team} data-block={c.id}>{parts.map((p) => <div key={p.key}>{p.node}</div>)}</article>,
    split: (room) => {
      if (h <= column) return null
      let fit = 0
      for (let used = 0; fit < parts.length - 1 && used + parts[fit].h <= room; fit++) used += parts[fit].h + BETWEEN
      return fit ? [entry(c, parts.slice(0, fit), column, piece), entry(c, parts.slice(fit), column, piece + 1)] : null
    }
  }
}

export const AlmanacPages = ({ doc, size, look }: { doc: ScriptDoc; size: PageSize; look: SheetLook }): ReactNode => {
  const width = columnWidth(size)
  const room = (column: number): number => columnRoom(size, column >> 1)
  const homebrew = homebrewOf(doc)
  const team = new Map<string, Team>(homebrew.map((c) => [c.id, c.team]))
  const columns = flow(homebrew.map((c) => entry(c, entryParts(doc, c, width), room(2))), room, APART)
  const pages = Array.from({ length: Math.max(1, Math.ceil(columns.length / 2)) }, (_, i) => columns.slice(i * 2, i * 2 + 2))
  return pages.map((page, i) => (
    <Page key={i} doc={doc} size={size} look={look} index={i} count={pages.length} spare={(page[i % 2 ? 0 : 1]?.left ?? room(i * 2)) > 110}
      teams={[...new Set(page.flatMap((column) => column.blocks.map((b) => team.get(b.key.replace(/\+\d+$/, ''))!)))]}>
      {homebrew.length ? [0, 1].map((k) => <div key={k} className="col" style={{ width: pt(width) }}>{page[k]?.blocks.map((b) => b.render(0))}</div>)
        : <p className="copy">This script has no homebrew characters, so there is nothing to explain.</p>}
    </Page>
  ))
}
