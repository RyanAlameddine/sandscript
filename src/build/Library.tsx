/** Every character you can use. Browsing shows tokens by team; searching shows rows, best match first, with the text that matched. */
import { useDraggable } from '@dnd-kit/core'
import Check from 'lucide-react/icons/check'
import Info from 'lucide-react/icons/info'
import Plus from 'lucide-react/icons/plus'
import Search from 'lucide-react/icons/search'
import X from 'lucide-react/icons/x'
import { TEAMS, type Character } from '@shared/types'
import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { EDITIONS, OFFICIAL, TEAM_INFO } from '../lib/data'
import { useStore } from '../store'
import { Button } from '../ui'
import { Token } from '../ui/Token'
import { search } from './search'
import { follow, inspect, useBuild, usePanes } from './state'
import { Ability, Matched, nameOf } from './text'

const toggle = (id: string): void => { useStore.getState().toggleCharacter(id); follow(id) }
export const originOf = (c: Character): string => (c.source === 'custom' ? 'Homebrew' : (EDITIONS.find((e) => e.id === c.edition)?.name ?? ''))

interface ItemProps { character: Character; on: boolean; /** Row with the ability, instead of a token to scan. */ row: boolean; query: string; top?: boolean; canDrag: boolean }

/** The heavy part, kept apart so that starting a drag doesn't redraw every token. */
const Face = memo(({ character: c, on, row, query, top }: Omit<ItemProps, 'canDrag'>): ReactNode => (
  <>
    <span className="build-item__token"><Token character={c} size={row ? 46 : 60} />{on && <span className="build-item__on"><Check size={12} strokeWidth={3.2} /></span>}</span>
    <span className="build-item__text">
      <span className="build-item__name"><Matched text={nameOf(c)} query={query} />{row && query && <span className="build-item__team">{TEAM_INFO[c.team].name}</span>}{top && <kbd>Enter to add</kbd>}</span>
      {row && <span className="build-item__ability">{query ? <Matched text={c.ability} query={query} /> : <Ability text={c.ability} />}</span>}
    </span>
  </>
))

const Item = memo(({ canDrag, ...face }: ItemProps): ReactNode => {
  const { character: c, on, row } = face
  const { setNodeRef, listeners } = useDraggable({ id: `lib:${c.id}`, data: { kind: 'library', id: c.id, team: c.team }, disabled: !canDrag || on })
  const { onMouseDown, onTouchStart } = listeners ?? {}
  return (
    <div ref={setNodeRef} className="build-item" data-char={c.id} data-team={c.team} data-row={row || undefined} data-on={on || undefined}>
      <button type="button" className="build-item__main" tabIndex={-1} aria-pressed={on} aria-keyshortcuts="I" aria-label={`${nameOf(c)}, ${TEAM_INFO[c.team].name}. ${c.ability}`}
        onMouseDown={onMouseDown as never} onTouchStart={onTouchStart as never} onClick={() => toggle(c.id)}>
        <Face {...face} />
      </button>
      <button type="button" className="build-item__info" tabIndex={-1} aria-label={`Details of ${nameOf(c)}`} title="Details (I)" onClick={() => inspect(c.id)}><Info size={row ? 17 : 15} /></button>
    </div>
  )
})

/** Shows the ability of the hovered or focused token beside the library, always in the same column. */
const Peek = ({ list, pool, showing }: { list: RefObject<HTMLDivElement | null>; pool: Character[]; /** Changes when the list does, which closes the card. */ showing: string }): ReactNode => {
  const [at, setAt] = useState<{ id: string; x: number; y: number } | null>(null)
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = list.current!
    let timer: ReturnType<typeof setTimeout> | undefined
    let open = false
    const hide = (): void => { clearTimeout(timer); open = false; setAt(null) }
    const show = (target: EventTarget | null, now: boolean): void => {
      const item = (target as HTMLElement).closest<HTMLElement>('.build-item:not([data-row])')
      clearTimeout(timer)
      if (!item) return
      timer = setTimeout(() => {
        const box = item.getBoundingClientRect()
        if (!box.width) return
        open = true
        setAt({ id: item.dataset.char!, x: el.getBoundingClientRect().right + 10, y: box.top + box.height / 2 })
      }, now || open ? 0 : 120)
    }
    const over = (e: PointerEvent): void => { if (e.pointerType === 'mouse' && !e.buttons) show(e.target, false) }
    const focus = (e: FocusEvent): void => { if ((e.target as HTMLElement).matches(':focus-visible')) show(e.target, true) }
    const on = { pointerover: over, focusin: focus, pointerleave: hide, focusout: hide, pointerdown: hide, scroll: hide } as Record<string, (e: never) => void>
    for (const [name, fn] of Object.entries(on)) el.addEventListener(name, fn as EventListener, { passive: true })
    return () => { hide(); for (const [name, fn] of Object.entries(on)) el.removeEventListener(name, fn as EventListener) }
  }, [list])
  useEffect(() => setAt(null), [showing])
  useLayoutEffect(() => {
    const el = card.current
    if (el && at) el.style.top = `${Math.max(8, Math.min(innerHeight - el.offsetHeight - 8, at.y - el.offsetHeight / 2))}px`
  }, [at])
  const c = at && pool.find((x) => x.id === at.id)
  if (!c) return null
  return (
    <div ref={card} className="build-peek" data-team={c.team} style={{ left: at.x }} aria-hidden="true">
      <strong>{nameOf(c)}</strong> <span>{TEAM_INFO[c.team].name}, {originOf(c)}</span>
      <p><Ability text={c.ability} /></p>
    </div>
  )
}

/** One tab stop for the whole list; arrows move by position on screen. */
const onListKey = (e: KeyboardEvent<HTMLDivElement>): void => {
  const current = (e.target as HTMLElement).closest<HTMLElement>('.build-item')
  if (!current || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key.toLowerCase() === 'i') { e.preventDefault(); inspect(current.dataset.char!); return }
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('.build-item')]
  const i = items.indexOf(current)
  let next: HTMLElement | undefined
  if (e.key === 'ArrowRight') next = items[i + 1]
  else if (e.key === 'ArrowLeft') next = items[i - 1]
  else if (e.key === 'Home') next = items[0]
  else if (e.key === 'End') next = items[items.length - 1]
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const step = e.key === 'ArrowDown' ? 1 : -1
    const from = current.getBoundingClientRect()
    let rowTop: number | undefined
    let best = Infinity
    for (let n = i + step; items[n]; n += step) {
      const box = items[n].getBoundingClientRect()
      if (Math.abs(box.top - from.top) < 4) continue
      rowTop ??= box.top
      if (Math.abs(box.top - rowTop) > 4) break
      if (Math.abs(box.left - from.left) < best) { best = Math.abs(box.left - from.left); next = items[n] }
    }
    if (rowTop === undefined && step < 0) { e.preventDefault(); document.querySelector<HTMLInputElement>('[data-search]')?.focus(); return }
  } else return
  e.preventDefault()
  next?.querySelector<HTMLElement>('.build-item__main')?.focus()
}

export const Library = (): ReactNode => {
  const library = useStore((s) => s.library)
  const customs = useStore((s) => s.doc.customs)
  const characterIds = useStore((s) => s.doc.characterIds)
  const openStudio = useStore((s) => s.openStudio)
  const team = useBuild((s) => s.team)
  const edition = useBuild((s) => s.edition)
  const panes = usePanes()
  const [query, setQuery] = useState('')
  const settled = useDeferredValue(query)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const pool = useMemo(() => {
    const homebrew = Object.values({ ...library, ...customs })
    return [...homebrew.sort((a, b) => a.name.localeCompare(b.name)), ...[...OFFICIAL].sort((a, b) => a.name.localeCompare(b.name))] as Character[]
  }, [library, customs])
  const shown = useMemo(() => pool.filter((c) => (!team || c.team === team) && (!edition || (edition === 'homebrew' ? c.source === 'custom' : c.source === 'official' && c.edition === edition))), [pool, team, edition])
  const hits = useMemo(() => search(shown, settled), [shown, settled])
  const onScript = useMemo(() => new Set(characterIds), [characterIds])
  const searching = !!settled.trim()
  const groups = useMemo(() => {
    if (searching) return [
      { key: 'names', label: 'Names', items: hits.filter((h) => h.byName).map((h) => h.character) },
      { key: 'abilities', label: 'Abilities', items: hits.filter((h) => !h.byName).map((h) => h.character) }
    ].filter((g) => g.items.length)
    return TEAMS.map((t) => ({ key: t as string, label: TEAM_INFO[t].plural, items: shown.filter((c) => c.team === t) })).filter((g) => g.items.length)
  }, [searching, hits, shown])
  const count = searching ? hits.length : shown.length
  const top = searching ? hits[0]?.character : undefined

  useEffect(() => { list.current!.scrollTop = 0 }, [settled, team, edition])
  // Exactly one item takes part in the tab order.
  useEffect(() => {
    if (!list.current!.querySelector('.build-item__main[tabindex="0"]')) list.current!.querySelector('.build-item__main')?.setAttribute('tabindex', '0')
  })
  const rove = (target: HTMLElement): void => {
    const button = target.closest('.build-item')?.querySelector('.build-item__main')
    if (!button) return
    list.current!.querySelectorAll('.build-item__main[tabindex="0"]').forEach((b) => b.setAttribute('tabindex', '-1'))
    button.setAttribute('tabindex', '0')
  }

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      // The list may still be catching up with fast typing.
      const best = search(shown, query)[0]?.character
      if (!best) return
      useStore.getState().addCharacter(best.id)
      follow(best.id)
      e.currentTarget.select()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      list.current!.querySelector<HTMLElement>('.build-item__main')?.focus()
    } else if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
  }
  const newLabel = `New ${team ? TEAM_INFO[team].name.toLowerCase() : 'character'}`
  const create = (): void => openStudio(team ? { team } : {})

  return (
    <section className="build-library" aria-label="Library">
      <div className="build-library__head">
        <div className="build-search">
          <Search size={16} aria-hidden="true" />
          <input ref={input} data-search className="input" type="text" role="searchbox" aria-label="Search characters" placeholder="Search names and abilities" autoComplete="off" spellCheck={false}
            value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onSearchKey} />
          {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); input.current?.focus() }}><X size={15} /></button>}
        </div>
        <div className="build-filters" role="group" aria-label="Filter">
          {TEAMS.map((t) => <button type="button" key={t} data-team={t} aria-pressed={team === t} onClick={() => useBuild.setState({ team: team === t ? null : t })}>{TEAM_INFO[t].plural}</button>)}
          <select aria-label="Edition" value={edition ?? ''} data-set={!!edition} onChange={(e) => useBuild.setState({ edition: e.target.value || null })}>
            <option value="">Any edition</option>
            <option value="homebrew">Homebrew</option>
            {EDITIONS.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      </div>
      <div className="build-library__list" ref={list} onKeyDown={onListKey} onFocus={(e) => rove(e.target)}>
        {groups.map((g) => (
          <div className="build-group" key={g.key} role="group" aria-label={g.label}>
            <h3 data-team={searching ? undefined : g.key}>{g.label} <span>{g.items.length}</span></h3>
            <div className="build-group__items" data-rows={searching || panes || undefined}>
              {g.items.map((c) => <Item key={c.id} character={c} on={onScript.has(c.id)} row={searching || panes} query={searching ? settled : ''} top={c === top && !onScript.has(c.id) && !panes} canDrag={!panes} />)}
            </div>
          </div>
        ))}
        {!count && (
          <div className="build-none">
            <p>{query.trim() ? `Nothing matches “${query.trim()}”${team || edition ? ' with these filters' : ''}.` : edition === 'homebrew' ? 'Characters you create appear here, in every script.' : 'No characters fit both filters.'}</p>
            {(team || edition) && <Button size="sm" onClick={() => useBuild.setState({ team: null, edition: null })}>Clear filters</Button>}
          </div>
        )}
      </div>
      <Peek list={list} pool={pool} showing={`${settled}|${team}|${edition}`} />
      <div className="build-library__foot"><Button onClick={create}><Plus size={16} />{newLabel}</Button></div>
      <span className="build-sr" role="status">{searching ? `${count} found.${top ? ` Enter adds ${nameOf(top)}.` : ''}` : ''}</span>
    </section>
  )
}
