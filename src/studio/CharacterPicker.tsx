import type { Character } from '@shared/types'
import ChevronDown from 'lucide-react/icons/chevron-down'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Token } from '../ui/Token'
import { matches } from './logic'

export interface PickerItem { id: string; name: string; character?: Character; /** Quiet text on the right. */ note?: string }

/** A searchable list. Shows the chosen item when `value` is set; otherwise it clears after each pick. */
export const CharacterPicker = ({ label, items, value, placeholder, onPick }: { label: string; items: PickerItem[]; value?: string; placeholder?: string; onPick: (id: string) => void }): ReactNode => {
  const uid = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const selected = items.find((i) => i.id === value)
  const shown = useMemo(() => (open ? (query.trim() ? items.filter((i) => matches(query, i.name)) : items) : []), [open, query, items])

  const show = (): void => { if (!open) { setQuery(''); setActive(Math.max(0, items.findIndex((i) => i.id === value))); setOpen(true) } }
  const hide = (): void => { setOpen(false); setQuery('') }
  const pick = (item: PickerItem | undefined): void => { if (item) { onPick(item.id); hide() } }

  useEffect(() => {
    if (!open || !list.current) return
    list.current.scrollIntoView({ block: 'nearest' })
    const chosen = list.current.querySelector<HTMLElement>('[data-active]')
    if (chosen) list.current.scrollTop = chosen.offsetTop - list.current.clientHeight / 2 + chosen.offsetHeight / 2
  }, [open])
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [open, active])

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      if (shown.length) setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length)
    } else if (e.key === 'Enter') { e.preventDefault(); if (open) pick(shown[active]); else show() }
    // Closes the list, not the dialog around it.
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); hide() }
  }

  return (
    <div className="studio-picker field" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide() }}>
      <div className="field__head"><label htmlFor={uid}>{label}</label></div>
      <div className="studio-picker__box">
        {selected?.character && !open && <Token character={selected.character} size={24} />}
        <input ref={input} id={uid} className="input" role="combobox" autoComplete="off" spellCheck={false} aria-expanded={open} aria-controls={`${uid}-l`} aria-autocomplete="list" aria-activedescendant={open && shown[active] ? `${uid}-${active}` : undefined}
          placeholder={open && selected ? selected.name : placeholder} value={open ? query : (selected?.name ?? '')} onClick={show} onKeyDown={onKey}
          onChange={(e) => { if (!open) setOpen(true); setQuery(open ? e.target.value : ((e.nativeEvent as InputEvent).data ?? '')); setActive(0) }} />
        <ChevronDown size={15} aria-hidden="true" />
      </div>
      {open && (
        <ul ref={list} id={`${uid}-l`} role="listbox" aria-label={label} tabIndex={-1} onMouseDown={(e) => e.preventDefault()}>
          {shown.map((item, i) => (
            <li key={item.id} id={`${uid}-${i}`} role="option" aria-selected={item.id === value} data-active={i === active || undefined} data-team={item.character?.team} onMouseMove={() => { if (i !== active) setActive(i) }} onClick={() => pick(item)}>
              {item.character ? <Token character={item.character} size={26} /> : <span className="studio-picker__blank" />}
              <span>{item.name}</span>{item.note && <small>{item.note}</small>}
            </li>
          ))}
          {!shown.length && <li className="studio-picker__none">Nothing called “{query.trim()}”.</li>}
        </ul>
      )}
    </div>
  )
}
