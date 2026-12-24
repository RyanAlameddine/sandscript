/** The player handout. */
import { TEAMS, type Character, type PageSize, type ScriptDoc, type Team } from '@shared/types'
import type { ReactNode } from 'react'
import { SETUP_COUNTS, TEAM_INFO } from '../lib/data'
import { activeJinxes, byTeam, scriptCharacters, type ActiveJinx } from '../lib/doc'
import type { PaperStyle } from './doc-css'
import { PAPER, flow, overflows, type Block, type FlowPage } from './doc-flow'
import { lineCount, textWidth } from './doc-metrics'
import { Art, PAD, Page, abilityText, bodyRoom, displayName, glueSetup, pt, spread } from './doc-parts'

const MIN = 7.5
const steps = (from: number, to: number): number[] => Array.from({ length: Math.round((from - to) / 0.25) + 1 }, (_, i) => from - i * 0.25)

interface Cell { key: string; starred?: boolean; height: (width: number) => number; node: ReactNode }
interface Scale { b: number; cols: 1 | 2; width: number; art: number; artGap: number; row: number; head: number; between: number; colGap: number; compact: boolean }
const scale = (b: number, cols: 1 | 2, size: PageSize): Scale => ({
  b, cols, width: PAPER[size].w - PAD * 2, art: b * (b < 8.5 ? 3.7 : 4.1), artGap: b * 0.85, row: b * (b < 8.5 ? 0.42 : 0.6), head: b * 2.15, between: b * (b < 8.5 ? 0.5 : 0.8), colGap: b * 2.1, compact: b < 9
})

const columns = (s: Scale, key: string, title: string, team: Team | undefined, cells: Cell[], continued = false): Block => {
  const cols = cells.length === 1 ? 1 : s.cols
  const width = cols === 1 ? s.width : (s.width - s.colGap) / 2
  const heights = cells.map((c) => c.height(width))
  // Reads down the left column, then the right. Rows line up across both.
  const rows = Math.ceil(cells.length / cols)
  const h = Array.from({ length: rows }, (_, i) => Math.max(heights[i], cols === 2 ? (heights[i + rows] ?? 0) : 0)).reduce((a, b) => a + b, (rows - 1) * s.row)
  return {
    key, h: s.head + h, stretch: rows - 1, starred: cells.some((c) => c.starred),
    render: (extra) => (
      <section key={key} data-team={team} data-block={key}>
        <div className="head"><h2>{title}</h2>{continued && <small>continued</small>}</div>
        <div className="cols" data-cols={cols} style={{ rowGap: pt(s.row + extra), gridTemplateRows: `repeat(${rows}, auto)` }}>{cells.map((c) => <div key={c.key}>{c.node}</div>)}</div>
      </section>
    ),
    split: (room) => {
      for (let k = cells.length - 1; k >= Math.min(2, cells.length - 1) && k > 0; k--) {
        const first = columns(s, key, title, team, cells.slice(0, k), continued)
        if (first.h <= room) return [first, columns(s, `${key}+`, title, team, cells.slice(k), true)]
      }
      return null
    }
  }
}

/** Splitting a long team asks for the same heights over and over. */
const once = (height: (width: number) => number): ((width: number) => number) => {
  const known = new Map<number, number>()
  return (width) => { let h = known.get(width); if (h === undefined) known.set(width, (h = height(width))); return h }
}

const characterCell = (s: Scale, c: Character, partners: Character[]): Cell => {
  const icon = s.b * 1.55
  const name = displayName(c)
  return {
    key: c.id, starred: c.ability.includes('*'),
    height: once((width) => {
      const w = width - s.art - s.artGap
      const nameLines = Math.max(lineCount(name, 'name', s.b * 1.12, w), Math.ceil((textWidth(name, 'name', s.b * 1.12) + (partners.length ? 5 : 0) + partners.length * (icon + 2)) / (w * 0.96)))
      const lines = c.ability.trim() ? lineCount(glueSetup(c.ability.trim()), c.ability.includes('[') ? 'bold' : 'body', s.b, w) : 0
      return Math.max(s.art, nameLines * s.b * 1.36 + lines * s.b * 1.22)
    }),
    node: (
      <div className="char" data-team={c.team} data-character={c.id}>
        <Art character={c} size={s.art} />
        <div><h3>{name}{partners.map((p) => <Art key={p.id} character={p} size={icon} />)}</h3><p className="copy">{abilityText(c.ability.trim())}</p></div>
      </div>
    )
  }
}

const jinxCell = (s: Scale, j: ActiveJinx): Cell => {
  const icon = s.b * 2.3
  const title = `${displayName(j.a)} and ${displayName(j.b)}`
  return {
    key: `${j.a.id}|${j.b.id}`,
    height: once((width) => Math.max(icon, lineCount(`${title}: ${j.reason}`, 'bold', s.b, width - icon * 2 - s.artGap) * s.b * 1.22)),
    node: <div className="pair"><span><Art character={j.a} size={icon} /><Art character={j.b} size={icon} /></span><p className="copy"><b>{title}:</b> {j.reason}</p></div>
  }
}

const ruleCell = (s: Scale, text: string, i: number): Cell => ({
  key: `rule${i}`, height: (width) => lineCount(text, 'body', s.b, width) * s.b * 1.22, node: <p className="copy">{text}</p>
})

const setupBlock = (s: Scale): Block => ({
  key: 'setup', h: s.head + s.b * 7.5 + 1.5,
  render: () => (
    <section key="setup" data-block="setup">
      <table className="setup">
        <thead><tr><th>Players</th>{Object.keys(SETUP_COUNTS).map((n) => <th key={n}>{n === '15' ? '15+' : n}</th>)}</tr></thead>
        <tbody>{(['townsfolk', 'outsider', 'minion', 'demon'] as const).map((team, row) => (
          <tr key={team} data-team={team}><th>{TEAM_INFO[team].plural}</th>{Object.entries(SETUP_COUNTS).map(([n, counts]) => <td key={n}>{counts[row]}</td>)}</tr>
        ))}</tbody>
      </table>
    </section>
  )
})

interface Layout { s: Scale; pages: FlowPage[] }

export const layoutSheet = (doc: ScriptDoc, size: PageSize, paper: PaperStyle): Layout => {
  const teams = byTeam(scriptCharacters(doc))
  const jinxes = activeJinxes(doc)
  const rules = doc.meta.bootlegger.map((r) => r.trim()).filter(Boolean)
  const partners = (id: string): Character[] => jinxes.flatMap((j) => (j.a.id === id ? [j.b] : j.b.id === id ? [j.a] : []))
  const core = TEAMS.slice(0, 4).filter((t) => teams[t].length)
  const extra = TEAMS.slice(4).filter((t) => teams[t].length)

  const attempt = (b: number, cols: 1 | 2, { apart = false, setup = false } = {}): Layout => {
    const s = scale(b, cols, size)
    const team = (t: Team): Block => columns(s, t, TEAM_INFO[t].plural, t, teams[t].map((c) => characterCell(s, c, partners(c.id))))
    const tail = extra.map(team)
    if (rules.length) tail.push(columns(s, 'rules', 'Homebrew rules', undefined, rules.map((r, i) => ruleCell(s, r, i))))
    if (jinxes.length) tail.push(columns(s, 'jinxes', 'Jinxes', undefined, jinxes.map((j) => jinxCell(s, j))))
    if (apart && tail.length) tail[0] = { ...tail[0], breakBefore: true }
    if (setup) tail.push(setupBlock(s))
    return { s, pages: flow([...core.map(team), ...tail], bodyRoom(size, paper, s.compact), s.between) }
  }

  const choose = (): { layout: Layout; apart: boolean } => {
    // One page if it can be read comfortably: one wide column for a handful of characters, two for a full script.
    for (const [b, cols] of [...steps(12, 10).map((x) => [x, 1] as const), ...steps(10.5, MIN).map((x) => [x, 2] as const)]) {
      const layout = attempt(b, cols)
      if (layout.pages.length === 1 && !overflows(layout.pages)) return { layout, apart: false }
    }
    // Otherwise the fewest pages, at the largest size that fits them, preferably with the main teams together on the first.
    const fewest = attempt(MIN, 2).pages.length
    if (extra.length || rules.length || jinxes.length) {
      for (const b of steps(9.5, MIN)) {
        const layout = attempt(b, 2, { apart: true })
        const main = layout.pages.findIndex((p) => p.blocks.some((x) => (core as string[]).includes(x.key.replace(/\+$/, ''))))
        const spills = layout.pages.slice(1).some((p) => p.blocks.some((x) => (core as string[]).includes(x.key.replace(/\+$/, ''))))
        if (main === 0 && !spills && layout.pages.length <= fewest && !overflows(layout.pages)) return { layout, apart: true }
      }
    }
    for (const b of [...steps(10, MIN), 7, 6, 5, 4]) {
      const layout = attempt(b, 2)
      if ((layout.pages.length <= fewest || b < MIN) && !overflows(layout.pages)) return { layout, apart: false }
    }
    return { layout: attempt(4, 2), apart: false }
  }

  const { layout, apart } = choose()
  if (!core.length) return layout
  // The setup table is a courtesy: only where it costs no page and hardly any size.
  for (const b of [layout.s.b, layout.s.b - 0.25, layout.s.b - 0.5]) {
    if (b !== layout.s.b && b < 8.25) break
    const withTable = attempt(b, layout.s.cols, { apart, setup: true })
    if (withTable.pages.length === layout.pages.length && !overflows(withTable.pages)) return withTable
  }
  return layout
}

export const SheetPages = ({ doc, size, paper }: { doc: ScriptDoc; size: PageSize; paper: PaperStyle }): ReactNode => {
  const { s, pages } = layoutSheet(doc, size, paper)
  return pages.map((page, i) => {
    const { extra, spare } = spread(page, s.b * 0.85)
    return (
      <Page key={i} doc={doc} size={size} paper={paper} index={i} count={pages.length} compact={s.compact} spare={spare} note={page.blocks.some((b) => b.starred) ? '* Not the first night' : undefined}
        style={{ '--b': pt(s.b), '--head': pt(s.head), '--between': pt(s.between + extra * 1.6), '--colgap': pt(s.colGap), '--artgap': pt(s.artGap) }}>
        {page.blocks.map((b) => b.render(extra))}
      </Page>
    )
  })
}
