/** A page or two on every homebrew character, for players who meet them for the first time. */
import type { CustomCharacter, PageSize, ScriptDoc } from '@shared/types'
import type { ReactNode } from 'react'
import { TEAM_INFO } from '../lib/data'
import { activeJinxes, getCharacter, scriptCharacters } from '../lib/doc'
import { Token } from '../ui/Token'
import type { PaperStyle } from './doc-css'
import { PAPER, flow, type Block } from './doc-flow'
import { lineCount, measuredNight, type Face } from './doc-metrics'
import { Art, PAD, Page, abilityText, bodyRoom, displayName, glueSetup, nightText, pt, spread } from './doc-parts'
import { ReminderFace } from './doc-tokens'

const SIDE = 124
const GAP = 16
const CHIP = 50
const B = 9.5
const LINE = B * 1.22
const BETWEEN = 7

export const homebrewOf = (doc: ScriptDoc): CustomCharacter[] => scriptCharacters(doc).filter((c): c is CustomCharacter => c.source === 'custom')

/** `notes` are private and deliberately absent here. */
const entryParts = (doc: ScriptDoc, c: CustomCharacter, width: number): Block[] => {
  const main = width - SIDE - GAP
  const height = (text: string, face: Face, size: number, line: number, w = main): number => (text ? lineCount(text, face, size, w) * line : 0)
  const ability = c.ability.trim()
  const flavor = c.flavor?.trim() ?? ''
  const blocks: Block[] = [{
    key: c.id,
    h: height(displayName(c), 'display', 24, 27) + 14 + (ability ? 4 + height(glueSetup(ability), 'bold', 11, 14.5) : 0) + (flavor ? 6 + height(flavor, 'display', 11.5, 15) : 0),
    render: () => (
      <article key={c.id} className="entry" data-team={c.team} data-block={c.id}>
        <div className="entry__side"><Token character={c} size={Math.round((SIDE * 4) / 3)} showName /></div>
        <div className="entry__main">
          <h2>{displayName(c)}</h2><p className="entry__team">{TEAM_INFO[c.team].name}</p>
          {ability && <p className="entry__ability">{abilityText(ability)}</p>}
          {flavor && <p className="entry__flavor">{flavor}</p>}
        </div>
      </article>
    )
  }]
  const part = (key: string, title: string, h: number, node: ReactNode): void => {
    if (h) blocks.push({ key: `${c.id}-${key}`, h: 14 + h, render: () => <div key={`${c.id}-${key}`} className="part" data-block={`${c.id}-${key}`} style={{ marginLeft: pt(SIDE + GAP) }}><h4>{title}</h4>{node}</div> })
  }
  const night = (key: string, title: string, text = ''): void => {
    const t = text.trim()
    part(key, title, height(measuredNight(t), 'body', B, LINE), <p className="copy">{nightText(t)}</p>)
  }
  night('first', 'First night', c.firstNight > 0 ? c.firstNightReminder : '')
  night('other', 'Other nights', c.otherNight > 0 ? c.otherNightReminder : '')
  const reminders = [...c.reminders, ...(c.remindersGlobal ?? [])].filter((r) => r.trim())
  const perRow = Math.floor((main + 6) / (CHIP + 6))
  part('reminders', reminders.length === 1 ? 'Reminder token' : 'Reminder tokens', reminders.length ? 3 + Math.ceil(reminders.length / perRow) * (CHIP + 6) : 0,
    <div className="chips">{reminders.map((r, i) => <span key={i} style={{ position: 'relative', width: pt(CHIP), height: pt(CHIP) }}><ReminderFace character={c} text={r} size={CHIP} /></span>)}</div>)
  const own = c.jinxes.flatMap((j) => { const other = getCharacter(doc, j.id); return other && j.reason.trim() ? [{ other, reason: j.reason.trim() }] : [] })
  for (const j of activeJinxes(doc)) {
    const other = j.a.id === c.id ? j.b : j.b.id === c.id ? j.a : null
    if (other && !own.some((o) => o.other.id === other.id)) own.push({ other, reason: j.reason })
  }
  own.forEach(({ other, reason }, i) => {
    const h = Math.max(22, height(`${displayName(other)}: ${reason}`, 'bold', B, LINE, main - 30))
    const node = <div className="pair" style={{ ['--artgap' as string]: '8pt' }}><Art character={other} size={22} /><p className="copy"><b>{displayName(other)}:</b> {reason}</p></div>
    if (i === 0) part('jinx', own.length === 1 ? 'Jinx' : 'Jinxes', h, node)
    else blocks.push({ key: `${c.id}-jinx${i}`, h, render: () => <div key={`${c.id}-jinx${i}`} style={{ marginLeft: pt(SIDE + GAP) }}>{node}</div> })
  })
  // The token hangs beside the text, so a short entry still needs its height.
  const short = SIDE - blocks.reduce((n, b) => n + b.h + BETWEEN, 0)
  if (short > 0) blocks.push({ key: `${c.id}-space`, h: short, render: () => <div key={`${c.id}-space`} style={{ height: pt(short) }} /> })
  return blocks
}

export const AlmanacPages = ({ doc, size, paper }: { doc: ScriptDoc; size: PageSize; paper: PaperStyle }): ReactNode => {
  const width = PAPER[size].w - PAD * 2
  const room = bodyRoom(size, paper, true)
  const total = (blocks: Block[]): number => blocks.reduce((n, b) => n + b.h + BETWEEN, 0)
  const queue: Block[] = []
  let page = 0
  let left = room(0)
  homebrewOf(doc).forEach((c, i) => {
    const parts = entryParts(doc, c, width)
    const h = total(parts) + (i ? 14 : 0)
    const fresh = i > 0 && h > left
    if (fresh) { page++; left = room(1); parts[0] = { ...parts[0], breakBefore: true } } else if (i) parts.unshift({ key: `rule-${c.id}`, h: 6, render: () => <div key={`rule-${c.id}`} className="part--rule" style={{ marginBottom: '5.5pt' }} /> })
    left -= h
    if (left < 0) { const last = flow([...queue, ...parts], room, BETWEEN); page = last.length - 1; left = last[page].left }
    queue.push(...parts)
  })
  const pages = queue.length ? flow(queue, room, BETWEEN) : [{ blocks: [], left: room(0) }]
  return pages.map((p, i) => (
    <Page key={i} doc={doc} size={size} paper={paper} index={i} count={pages.length} compact heading="Almanac" spare={spread(p, 0).spare} style={{ '--b': pt(B), '--side': pt(SIDE), '--between': pt(BETWEEN) }}>
      {p.blocks.length ? p.blocks.map((b) => b.render(0)) : <p className="copy">This script has no homebrew characters, so there is nothing to explain.</p>}
    </Page>
  ))
}
