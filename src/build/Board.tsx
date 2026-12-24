/** The script itself, laid out like a character sheet. */
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import FolderOpen from 'lucide-react/icons/folder-open'
import GripVertical from 'lucide-react/icons/grip-vertical'
import Plus from 'lucide-react/icons/plus'
import Search from 'lucide-react/icons/search'
import X from 'lucide-react/icons/x'
import { TEAMS, type Character, type Team } from '@shared/types'
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { TEAM_INFO } from '../lib/data'
import { byTeam, scriptCharacters, sortForSheet } from '../lib/doc'
import { validate } from '../lib/validate'
import { useStore } from '../store'
import { Button } from '../ui'
import { Token } from '../ui/Token'
import { ScriptDetails } from './ScriptDetails'
import { browse, inspect, useBuild, useNarrow, usePanes } from './state'
import { Ability, nameOf } from './text'

export const RowFace = memo(({ character: c }: { character: Character }): ReactNode => (
  <><Token character={c} size={48} /><span className="build-row__name">{nameOf(c)}</span><span className="build-row__ability"><Ability text={c.ability} /></span></>
))

/** Keeps keyboard focus near the gap a removed character leaves. */
const remove = (id: string): void => {
  const rows = [...document.querySelectorAll<HTMLElement>('.build-row')]
  const i = rows.findIndex((r) => r.dataset.id === id)
  const next = (rows[i + 1] ?? rows[i - 1])?.dataset.id
  useStore.getState().removeCharacter(id)
  requestAnimationFrame(() => { if (next) document.querySelector<HTMLElement>(`.build-row[data-id="${CSS_escape(next)}"] .build-row__main`)?.focus({ preventScroll: true }) })
}
const CSS_escape = (s: string): string => globalThis.CSS.escape(s)

const Row = memo(({ character: c, selected, drop }: { character: Character; selected: boolean; drop?: 'before' | 'after' }): ReactNode => {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: c.id, data: { kind: 'row', id: c.id, team: c.team } })
  const { onKeyDown, ...pointer } = listeners ?? {}
  return (
    <div ref={setNodeRef} className="build-row" data-id={c.id} data-team={c.team} data-selected={selected || undefined} data-dragging={isDragging || undefined} data-drop={drop}
      style={{ transform: CSS.Translate.toString(transform), transition }} {...pointer}>
      <button type="button" className="build-row__grip" ref={setActivatorNodeRef} {...attributes} role="button" aria-label={`Move ${nameOf(c)}`} title="Drag to reorder" onKeyDown={onKeyDown as never}><GripVertical size={16} /></button>
      <button type="button" className="build-row__main" aria-pressed={selected} aria-keyshortcuts="Delete" onClick={() => inspect(c.id)} onKeyDown={(e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(c.id) } }}><RowFace character={c} /></button>
      <button type="button" className="build-row__remove" aria-label={`Remove ${nameOf(c)}`} title="Remove" onClick={() => remove(c.id)}><X size={16} /></button>
    </div>
  )
})

const Section = memo(({ team, characters, selectedId }: { team: Team; characters: Character[]; selectedId: string | null }): ReactNode => {
  const drop = useBuild((s) => (s.drop?.team === team ? s.drop : null))
  const info = TEAM_INFO[team]
  const ids = useMemo(() => characters.map((c) => c.id), [characters])
  return (
    <section className="build-section" data-team={team} data-drop={(drop && !drop.id) || undefined} aria-labelledby={`build-${team}`}>
      <header>
        <h2 id={`build-${team}`}>{info.plural}</h2>
        <span className="build-section__count">{characters.length}{info.target > 0 && ` of ${info.target}`}</span>
        <Button size="sm" variant="ghost" aria-label={`Add ${info.plural}`} onClick={() => browse(team)}><Plus size={14} />Add</Button>
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {characters.map((c) => <Row key={c.id} character={c} selected={c.id === selectedId} drop={drop?.id === c.id ? (drop.after ? 'after' : 'before') : undefined} />)}
      </SortableContext>
      {!characters.length && <p className="build-section__none">No {info.plural} yet</p>}
    </section>
  )
})

const clear = (): void => {
  const { doc: before, clearScript, toast } = useStore.getState()
  clearScript()
  toast({ tone: 'info', message: `Removed ${before.characterIds.length} ${before.characterIds.length === 1 ? 'character' : 'characters'}.`, action: { label: 'Undo', run: () => {
    const s = useStore.getState()
    if (s.past[s.past.length - 1] === before) return s.undo()
    // Something else changed since: put the characters back, keep the rest. Skipped once another script is open.
    if (s.past.includes(before)) s.mutate((d) => ({ ...d, characterIds: [...new Set([...before.characterIds, ...d.characterIds])].filter((id) => d.customs[id] || !before.customs[id]), firstNight: before.firstNight, otherNight: before.otherNight }))
  } } })
}

const sort = (): void => {
  const { doc, autoSort, toast } = useStore.getState()
  const now = scriptCharacters(doc)
  const flat = (list: Character[]): string => Object.values(byTeam(list)).flat().map((c) => c.id).join()
  if (flat(now) === flat(sortForSheet(now))) toast({ tone: 'info', message: 'Already in the official sheet order.' })
  else autoSort()
}

const Start = ({ canDrag }: { canDrag: boolean }): ReactNode => (
  <div className="build-start">
    <h2>Start your script</h2>
    <p>{canDrag ? 'Pick characters from the library, or drag them here.' : 'Pick characters from the library.'} A full script usually has {TEAM_INFO.townsfolk.target} Townsfolk, {TEAM_INFO.outsider.target} Outsiders, {TEAM_INFO.minion.target} Minions and {TEAM_INFO.demon.target} Demons.</p>
    <div>
      <Button variant="primary" onClick={() => browse(null)}><Search size={16} />Find characters</Button>
      <Button onClick={() => useStore.getState().openStudio()}><Plus size={16} />New character</Button>
      <Button onClick={() => void useStore.getState().openProject()}><FolderOpen size={16} />Open a file</Button>
    </div>
  </div>
)

export const Board = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const selectedId = useStore((s) => s.selectedId)
  const narrow = useNarrow()
  const panes = usePanes()
  const [details, setDetails] = useState(false)
  const { setNodeRef } = useDroppable({ id: 'board', data: { kind: 'board' } })
  const dropping = useBuild((s) => !!s.drop)
  const scroller = useRef<HTMLDivElement>(null)
  // Each team keeps its array while unchanged, so only the edited section redraws.
  const previous = useRef<Partial<Record<Team, Character[]>>>({})
  const teams = useMemo(() => {
    const next = byTeam(scriptCharacters(doc))
    for (const t of TEAMS) {
      const old = previous.current[t]
      if (old && old.length === next[t].length && old.every((c, i) => c === next[t][i])) next[t] = old
    }
    previous.current = next
    return next
  }, [doc])
  const count = doc.characterIds.length
  const issues = useMemo(() => (narrow ? validate(doc).length : 0), [doc, narrow])

  const present = !!selectedId && doc.characterIds.includes(selectedId)
  useEffect(() => {
    if (present && !useBuild.getState().sheet) scroller.current?.querySelector(`.build-row[data-id="${CSS_escape(selectedId!)}"]`)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [selectedId, present])

  return (
    <section className="build-board" aria-label="Script">
      <div className="build-toolbar">
        <span className="build-toolbar__count">{count === 0 ? 'No characters yet' : count === 1 ? '1 character' : `${count} characters`}</span>
        {narrow && <Button size="sm" variant="ghost" onClick={() => inspect(null)}>{issues ? `Check (${issues})` : 'Check'}</Button>}
        {count > 0 && <><Button size="sm" variant="ghost" title="Order each team as official sheets do" onClick={sort}>Sort</Button><Button size="sm" variant="ghost" onClick={clear}>Clear</Button></>}
        <Button size="sm" variant="ghost" onClick={() => setDetails(true)}>Script details</Button>
      </div>
      <div className="build-board__scroll" ref={(el) => { scroller.current = el; setNodeRef(el) }} data-board data-dropping={dropping || undefined}>
        {count ? <div className="build-sheet">{TEAMS.map((t) => (TEAM_INFO[t].target > 0 || teams[t].length > 0) && <Section key={t} team={t} characters={teams[t]} selectedId={selectedId} />)}</div> : <Start canDrag={!panes} />}
      </div>
      {details && <ScriptDetails onClose={() => setDetails(false)} />}
    </section>
  )
}
