/**
 * The format the official script tool prints: characters on the front, both night orders, jinxes and travellers on the back.
 * Positions are in points on A4, read off the official PDFs in vendor/botc-release/wc25.
 */
import type { Character, NightKey, PageSize, ScriptDoc, Team } from '@shared/types'
import type { ReactNode } from 'react'
import { TEAM_INFO } from '../lib/data'
import { activeJinxes, byTeam, scriptCharacters, type ActiveJinx } from '../lib/doc'
import { nightSteps, type NightStep } from '../lib/night'
import { PAPER, flow, overflows, type Block, type FlowPage } from './doc-flow'
import { lineCount, textWidth } from './doc-metrics'
import { Art, displayName, glueSetup, pt, vars } from './doc-parts'

const MARGIN = 16
const TOP = 36.7
const FOOT = 18
const PITCH = 28.7
const ABILITY_X = 118
const NAME_WIDTH = 62
const PARTNER = 14
/** From a section's rule to its first row, and from its last row to the next rule. */
const BELOW = 8.6
const ABOVE = 10.6
const LEADING = 1.22
const CREDIT = 'Blood on the Clocktower © Steven Medway, bloodontheclocktower.com'

/** Drawn homebrew icons fill their box to the edge; official ones don't. */
const Icon = ({ character, size }: { character: Character; size: number }): ReactNode => <Art character={character} size={character.source === 'custom' && character.art.kind === 'glyph' ? size * 0.86 : size} />

const scriptName = (doc: ScriptDoc): string => doc.meta.name.trim() || 'Untitled script'
const homebrewRules = (doc: ScriptDoc): string[] => doc.meta.bootlegger.map((r) => r.trim()).filter(Boolean)
const fit = (text: string, face: 'title' | 'stdBold', width: number, max: number, min: number): number => Math.max(min, Math.min(max, (width / Math.max(1, textWidth(text, face, 1))) * 0.98))

/** Rules sit under the title when they fit on its one small line, and on the back otherwise. */
export const rulesOnFront = (doc: ScriptDoc, size: PageSize): boolean => {
  const rules = homebrewRules(doc)
  return rules.length > 0 && textWidth(rules.join('  •  '), 'stdBold', 5.5) < PAPER[size].w - MARGIN * 2 - 110
}

/** A name's type size: `b`, or a little less where that keeps it on one line or a long word whole. */
const nameSize = (name: string, b: number): number => {
  const whole = fit(name, 'stdBold', NAME_WIDTH, b, 0)
  return whole >= b * 0.88 ? whole : Math.max(b * 0.6, Math.min(...name.split(/\s+/).map((w) => fit(w, 'stdBold', NAME_WIDTH, b, 0))))
}

interface Front { b: number; pages: FlowPage[] }

export const layoutFront = (doc: ScriptDoc, size: PageSize): Front => {
  const teams = byTeam(scriptCharacters(doc))
  const jinxes = activeJinxes(doc)
  const core = (['townsfolk', 'outsider', 'minion', 'demon'] as const).filter((t) => teams[t].length)
  const width = PAPER[size].w - ABILITY_X - MARGIN
  // As on official sheets, only the character that carries the jinx shows the other's icon.
  const partners = (id: string): Character[] => jinxes.filter((j) => j.a.id === id).map((j) => j.b)

  const attempt = (k: number, b: number): Front => {
    const pitch = PITCH * k
    const leading = b * LEADING
    const partner = PARTNER * k
    const row = (c: Character): { h: number; node: ReactNode } => {
      const type = nameSize(displayName(c), b)
      const names = lineCount(displayName(c), 'stdBold', type, NAME_WIDTH)
      const icons = partners(c.id)
      const iconRows = Math.ceil(icons.length / Math.max(1, Math.floor((NAME_WIDTH + 4) / partner)))
      const ability = c.ability.trim()
      const lines = ability ? lineCount(glueSetup(ability), 'std', b, width) : 0
      const h = Math.max(pitch, lines * leading + b * 0.5, names * leading + b * 0.5, names > 1 || iconRows > 1 ? names * leading + iconRows * partner * 2 - partner * 0.6 : 0)
      return {
        h,
        node: (
          <div className="s-row" data-character={c.id} style={{ height: pt(h) }}>
            <Icon character={c} size={Math.min(30, pitch * 1.02)} />
            <div className="s-name"><h3 style={{ fontSize: pt(type) }}>{displayName(c)}</h3>{icons.length > 0 && <div className="s-partners">{icons.map((p) => <Art key={p.id} character={p} size={partner} />)}</div>}</div>
            <p>{glueSetup(ability)}</p>
          </div>
        )
      }
    }
    const blocks = core.flatMap((team, t) => teams[team].map((c, i): Block => {
      const { h, node } = row(c)
      const above = i === 0 && t > 0 ? ABOVE : 0
      return {
        key: `${team}|${c.id}`, starred: c.ability.includes('*'), h: h + (i === 0 ? above + BELOW : 0),
        render: () => <div key={c.id}>{i === 0 && <Heading team={team} above={above} />}{node}</div>
      }
    }))
    // Later pages repeat the heading of the team they continue.
    return { b, pages: flow(blocks, (i) => PAPER[size].h - TOP - FOOT - (i ? BELOW : 0), 0) }
  }

  const scales = Array.from({ length: 19 }, (_, i) => 1 - i * 0.02).map((k) => [k, Math.max(6.5, 8.5 * k)] as const)
  const fewest = attempt(...scales[scales.length - 1]).pages.length
  for (const [k, b] of [...scales, ...[6, 5, 4, 3].map((b) => [0.6, b] as const)]) {
    const front = attempt(k, b)
    if ((front.pages.length <= fewest || b < 6.5) && !overflows(front.pages)) return front
  }
  return attempt(0.6, 3)
}

const Heading = ({ team, above = 0 }: { team: Team; above?: number }): ReactNode => (
  <div className="s-head" data-block={team} style={{ marginTop: pt(above), height: pt(BELOW) }}><h2>{TEAM_INFO[team].plural}</h2></div>
)

const Mast = ({ doc, size }: { doc: ScriptDoc; size: PageSize }): ReactNode => {
  const teams = byTeam(scriptCharacters(doc))
  const special = [...teams.fabled, ...teams.loric]
  const width = PAPER[size].w - MARGIN * 2
  const name = scriptName(doc)
  const by = doc.meta.author.trim() && `by ${doc.meta.author.trim()}`
  // The names at the right give way to a long title; the back lists them all.
  const wanted = special.map((c) => 28 + textWidth(displayName(c), 'std', 8))
  const free = width - Math.min(width * 0.62, textWidth(name.toUpperCase(), 'title', 13) + textWidth(by, 'std', 8.5) + 24)
  let used = 0
  const shown = special.filter((_, i) => (used += wanted[i]) <= free)
  const taken = shown.reduce((n, _, i) => n + wanted[i], 0)
  return (
    <header className="s-mast">
      <h1 style={{ fontSize: pt(fit(name.toUpperCase(), 'title', width - taken - Math.min(120, textWidth(by, 'std', 8.5)) - 16, 13, 8)) }}>{name}</h1>
      {by && <span className="s-by">{by}</span>}
      <div className="s-special">{shown.map((c) => <span key={c.id}><Icon character={c} size={18} />{displayName(c)}</span>)}</div>
      {rulesOnFront(doc, size) && <p>{homebrewRules(doc).join('  •  ')}</p>}
    </header>
  )
}

/** The palmette between the rules, and the larger one that closes a ribbon. */
const Leaf = ({ className }: { className: string }): ReactNode => (
  <svg className={className} viewBox="0 0 40 30" fill="currentColor" aria-hidden="true">
    {[-72, 72, -37, 37, 0].map((turn) => <path key={turn} d="M20 25C14.500 20 14 9 20 3 26 9 25.500 20 20 25Z" transform={`rotate(${turn} 20 25) translate(0 ${Math.abs(turn) / 14})`} />)}
    <path d="M14 26H26L20 30Z" />
  </svg>
)

/** Points of a sun with alternating long and short radii. */
const SUN = Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 9.5 : 15; const a = (i / 28) * Math.PI * 2; return `${(24 + r * Math.sin(a)).toFixed(1)},${(24 - r * Math.cos(a)).toFixed(1)}` }).join(' ')

const Sign = ({ id, size }: { id: string; size: number }): ReactNode => (
  <svg className="art" viewBox="0 0 48 48" style={{ width: pt(size), height: pt(size) }} aria-hidden="true">
    {id === 'dusk' && <><circle cx="24" cy="24" r="22" fill="#241d3b" /><path d="M31 33A13 13 0 1 1 24 11 11 11 0 0 0 31 33Z" fill="#f4efe4" /><path d="M34 13l1.200 2.800 2.800 1.200-2.800 1.200L34 21l-1.200-2.800L30 17l2.800-1.200ZM37 25l.8 1.700 1.700.8-1.700.8L37 30l-.8-1.700-1.700-.8 1.700-.8Z" fill="#f4efe4" /></>}
    {id === 'dawn' && <><circle cx="24" cy="24" r="22" fill="#cc8512" /><polygon points={SUN} fill="#fbf4e2" /></>}
    {(id === 'minioninfo' || id === 'demoninfo') && <><circle cx="24" cy="24" r="20" fill="#fff" stroke="#85817d" strokeWidth="3" /><text x="24" y="32" textAnchor="middle" fontSize="23" fill="#6d6966">{id === 'minioninfo' ? 'M' : 'D'}</text></>}
  </svg>
)

const NIGHT_TOP = 46.4
const NIGHT_PITCH = 30.1
const LIST_NAME = 71

const Night = ({ doc, night, title, height }: { doc: ScriptDoc; night: NightKey; title: string; height: number }): ReactNode => {
  const steps = nightSteps(doc, night)
  const pitch = Math.min(NIGHT_PITCH, (height - NIGHT_TOP * 2) / Math.max(1, steps.length - 1))
  const name = (s: NightStep): string => (s.character ? displayName(s.character) : s.name)
  // The largest type at which the name, on as many lines as it needs, stays within its step.
  const type = (text: string): number => [8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5, 4.5, 4, 3].find((b) => lineCount(text, 'stdBold', b, LIST_NAME) * b * 1.08 <= pitch && Math.max(...text.split(/\s+/).map((w) => textWidth(w, 'stdBold', b))) <= LIST_NAME) ?? 2.5
  return (
    <div className="s-night" data-night={night}>
      <ol style={{ top: pt(NIGHT_TOP - pitch / 2) }}>
        {steps.map((s) => (
          <li key={s.id} data-step={s.id} style={{ height: pt(pitch) }}>
            {s.character ? <Icon character={s.character} size={Math.min(30, pitch)} /> : <Sign id={s.id} size={Math.min(27, pitch * 0.9)} />}
            <span style={{ fontSize: pt(type(name(s))) }}>{name(s)}</span>
          </li>
        ))}
      </ol>
      <svg className="s-ribbon" viewBox={`0 0 53 ${height - 67}`} style={{ height: pt(height - 67) }} aria-hidden="true"><path d={`M0 0H53V${height - 67}L26.500 ${height - 93} 0 ${height - 67}Z`} fill="#f1ede5" /></svg>
      <h2 aria-label={title}>{[...title].map((letter, i) => <span key={i} aria-hidden="true">{letter}</span>)}<Leaf className="s-leaf s-leaf--large" /></h2>
    </div>
  )
}

const JINX_TOP = 116
const RECOMMENDED = 299
const MIDDLE = 213
interface Note { key: string; pair?: ActiveJinx; text: string }

/** What fits between the jinxes heading and the recommendations, and what has to go on another page. */
export const layoutNotes = (doc: ScriptDoc, size: PageSize): { b: number; gap: number; notes: Note[]; rest: Note[] } => {
  const notes: Note[] = [
    ...activeJinxes(doc).map((j) => ({ key: `${j.a.id}|${j.b.id}`, pair: j, text: j.reason.trim() || `${displayName(j.a)} and ${displayName(j.b)} are jinxed.` })),
    ...(rulesOnFront(doc, size) ? [] : homebrewRules(doc).map((text, i) => ({ key: `rule${i}`, text })))
  ]
  const room = PAPER[size].h - RECOMMENDED - JINX_TOP
  const measure = (b: number, gap: number, some: Note[]): number => some.reduce((h, n) => h + noteHeight(n, b) + gap, 0)
  for (const [b, gap] of [[7.4, 20], [7.4, 14], [7.4, 9], [7, 7], [6.5, 6], [6.5, 4], [6, 3]]) {
    if (measure(b, gap, notes) <= room) return { b, gap, notes, rest: [] }
  }
  let count = notes.length
  while (count && measure(6.5, 5, notes.slice(0, count)) > room) count--
  return { b: 6.5, gap: 5, notes: notes.slice(0, count), rest: notes.slice(count) }
}
const noteIcon = (b: number): number => b * 3.6
const noteHeight = (n: Note, b: number, width = MIDDLE): number =>
  Math.max(n.pair ? noteIcon(b) : 0, lineCount(n.text, 'std', b, width - (n.pair ? noteIcon(b) * 2 + 12 : 0)) * b * 1.38)

const NoteRow = ({ note: { pair, text }, b, gap }: { note: Note; b: number; gap: number }): ReactNode => (
  <div className="s-note" style={{ fontSize: pt(b), marginBottom: pt(gap) }}>
    {pair && <><Icon character={pair.a} size={noteIcon(b)} /><Icon character={pair.b} size={noteIcon(b)} /></>}
    <p>{text}</p>
  </div>
)

const notesTitle = (notes: Note[]): string => (notes.some((n) => n.pair) || !notes.length ? 'Jinxes' : 'Homebrew rules')
const Rule = (): ReactNode => <div className="s-rule"><Leaf className="s-leaf" /></div>

const Recommended = ({ title, characters }: { title: string; characters: Character[] }): ReactNode => {
  const pitch = Math.min(36, 180 / Math.max(1, characters.length))
  return (
    <div>
      <h3>{title}</h3>
      {characters.map((c) => <div key={c.id} className="s-pick" data-character={c.id} style={{ height: pt(pitch), fontSize: pt(Math.min(8, pitch * 0.6)) }}><Icon character={c} size={Math.min(28, pitch)} /><span>{displayName(c)}</span></div>)}
      {!characters.length && <p>None available</p>}
    </div>
  )
}

export const StandardPages = ({ doc, size }: { doc: ScriptDoc; size: PageSize }): ReactNode => {
  const { b, pages } = layoutFront(doc, size)
  const { w, h } = PAPER[size]
  const teams = byTeam(scriptCharacters(doc))
  const notes = layoutNotes(doc, size)
  const name = scriptName(doc)
  const more = flow(notes.rest.map((n): Block => ({ key: n.key, h: noteHeight(n, 8.5, w - MARGIN * 2) + 8, render: () => <NoteRow key={n.key} note={n} b={8.5} gap={8} /> })), () => h - 60 - FOOT, 0)
  return (
    <>
      {pages.map((page, i) => (
        <section key={i} className="page" data-paper="standard" style={vars({ '--b': pt(b) })}>
          {i === 0 && <Mast doc={doc} size={size} />}
          <div className="s-body" style={{ top: pt(TOP), height: pt(h - TOP - FOOT) }}>
            {i === 0 && !page.blocks.length && <div className="s-head" />}
            {i > 0 && page.blocks[0] && !startsTeam(page.blocks[0], teams) && <Heading team={page.blocks[0].key.split('|')[0] as Team} />}
            {page.blocks.map((block) => block.render(0))}
          </div>
          <footer className="s-foot"><span>{CREDIT}</span>{page.blocks.some((x) => x.starred) && <b>*Not the first night</b>}</footer>
        </section>
      ))}
      <section className="page" data-paper="standard">
        <Night doc={doc} night="firstNight" title="First night" height={h} />
        <Night doc={doc} night="otherNight" title="Other nights" height={h} />
        <div className="s-middle">
          <h1 style={{ fontSize: pt(fit(name.toUpperCase(), 'title', MIDDLE, 18, 9)) }}>{name}</h1>
          <Rule />
          <h2>{notesTitle(notes.notes)}</h2>
          <div className="s-notes">
            {notes.notes.map((n) => <NoteRow key={n.key} note={n} b={notes.b} gap={notes.gap} />)}
            {!notes.notes.length && <p className="s-none">None</p>}
          </div>
        </div>
        <div className="s-recommended">
          <h1>Recommended</h1>
          <Rule />
          <div><Recommended title="Travellers" characters={teams.traveller} /><Recommended title={teams.loric.length ? 'Fabled & Loric' : 'Fabled'} characters={[...teams.fabled, ...teams.loric]} /></div>
        </div>
        <footer className="s-foot s-foot--back">{CREDIT}</footer>
      </section>
      {notes.rest.length > 0 && more.map((page, i) => (
        <section key={`more${i}`} className="page" data-paper="standard">
          <h2 className="s-more">{notesTitle(notes.rest)}, continued</h2>
          <div className="s-more-notes">{page.blocks.map((block) => block.render(0))}</div>
          <footer className="s-foot"><span>{CREDIT}</span></footer>
        </section>
      ))}
    </>
  )
}
const startsTeam = (block: Block, teams: Record<Team, Character[]>): boolean => {
  const [team, id] = block.key.split('|')
  return teams[team as Team][0]?.id === id
}
