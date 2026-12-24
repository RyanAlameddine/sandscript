import type { NightKey, ScriptDoc } from '@shared/types'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import GripVertical from 'lucide-react/icons/grip-vertical'
import { useMemo, useState, type ReactNode } from 'react'
import { isWaking } from '../lib/data'
import { scriptCharacters } from '../lib/doc'
import { nightSteps, type NightStep } from '../lib/night'
import { nightText } from '../output/doc-parts'
import { useStore } from '../store'
import { Button, Empty, Segmented } from '../ui'
import { Token } from '../ui/Token'
import './night.css'

/** Small signs for the steps that aren't characters. */
const StepSign = ({ id, size }: { id: string; size: string }): ReactNode => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="step__sign">
    {id === 'dusk' && <path d="M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500Z" />}
    {id === 'dawn' && <path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 5.500v3M4.500 10l2 1.700M19.500 10l-2 1.700" />}
    {(id === 'minioninfo' || id === 'demoninfo') && <><circle cx="12" cy="12" r="8.500" /><path d="M12 11v5M12 8v.1" /></>}
  </svg>
)

const NIGHTS: { id: NightKey; label: string; asleep: string }[] = [
  { id: 'firstNight', label: 'First night', asleep: "Don't wake on the first night" },
  { id: 'otherNight', label: 'Other nights', asleep: "Don't wake on other nights" }
]
const nameOf = (s: { name: string }): string => s.name.trim() || 'Unnamed character'
/** Dusk and dawn stay put, but characters can go before dusk or after dawn: Leviathan and Vizier do. */
const isFixed = (id: string): boolean => id === 'dusk' || id === 'dawn'

const StepBody = ({ step, night }: { step: NightStep; night: string }): ReactNode => {
  const openStudio = useStore((s) => s.openStudio)
  const custom = step.character?.source === 'custom'
  const text = step.text.trim()
  return (
    <>
      <span className="night__art">{step.character ? <Token character={step.character} size={44} /> : <StepSign id={step.id} size="22" />}</span>
      <div className="night__text">
        <h3>{custom ? <button type="button" className="night__edit" title="Edit this character" onClick={() => openStudio({ id: step.id })}>{nameOf(step)}</button> : nameOf(step)}</h3>
        {text && <p>{nightText(text)}</p>}
        {!text && custom && <p className="night__missing">No instruction for {night} yet. <button type="button" className="night__link" onClick={() => openStudio({ id: step.id })}>Write one</button></p>}
      </div>
    </>
  )
}

/** A place that others can move past. */
const FixedStep = ({ step, number, night }: { step: NightStep; number: number; night: string }): ReactNode => {
  const { setNodeRef, transform, transition } = useSortable({ id: step.id, disabled: { draggable: true } })
  return (
    <li ref={setNodeRef} className="night__step" data-step={step.id} data-special style={{ transform: transform ? `translateY(${Math.round(transform.y)}px)` : undefined, transition }}>
      <span className="night__grip night__grip--fixed"><span>{number}</span></span><StepBody step={step} night={night} />
    </li>
  )
}

const MovableStep = ({ step, number, night }: { step: NightStep; number: number; night: string }): ReactNode => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.id })
  return (
    <li ref={setNodeRef} className="night__step" data-step={step.id} data-team={step.character?.team} data-special={!step.character || undefined} data-dragging={isDragging || undefined}
      style={{ transform: transform ? `translateY(${Math.round(transform.y)}px)` : undefined, transition }}>
      <button ref={setActivatorNodeRef} type="button" className="night__grip" {...attributes} {...listeners} aria-label={`Move ${nameOf(step)}, step ${number}`}>
        <GripVertical size={16} aria-hidden="true" /><span>{number}</span>
      </button>
      <StepBody step={step} night={night} />
    </li>
  )
}

const Night = ({ doc, night, shown }: { doc: ScriptDoc; night: (typeof NIGHTS)[number]; shown: boolean }): ReactNode => {
  const setNightOrder = useStore((s) => s.setNightOrder)
  const openStudio = useStore((s) => s.openStudio)
  const steps = useMemo(() => nightSteps(doc, night.id), [doc, night.id])
  const asleep = useMemo(() => scriptCharacters(doc).filter((c) => !isWaking(c, night.id)), [doc, night.id])
  const ids = useMemo(() => steps.map((s) => s.id), [steps])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const onDragEnd = ({ active, over }: DragEndEvent): void => {
    if (!over || active.id === over.id) return
    setNightOrder(night.id, arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }
  const name = (id: string | number): string => nameOf(steps.find((s) => s.id === id) ?? { name: '' })
  const place = (id: string | number): number => steps.findIndex((s) => s.id === id) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}, step ${place(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} is now at step ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${name(active.id)} at step ${place(over.id)}.` : `Dropped ${name(active.id)}.`),
    onDragCancel: ({ active }) => `${name(active.id)} is back where it was.`
  }

  return (
    <section className="night__col" data-shown={shown} aria-label={night.label}>
      <header className="night__head">
        <h2>{night.label}</h2>
        {doc[night.id] && <div className="night__manual"><span>Your own order</span><Button size="sm" onClick={() => setNightOrder(night.id, undefined)}>Reset to automatic</Button></div>}
      </header>
      <DndContext id={night.id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: 'Press space to pick up a step, the arrow keys to move it, space again to drop it, or Escape to cancel.' } }}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="night__list">
            {steps.map((step, i) => isFixed(step.id)
              ? <FixedStep key={step.id} step={step} number={i + 1} night={night.label.toLowerCase()} />
              : <MovableStep key={step.id} step={step} number={i + 1} night={night.label.toLowerCase()} />)}
          </ol>
        </SortableContext>
      </DndContext>
      {asleep.length > 0 && (
        <div className="night__asleep">
          <h3>{night.asleep}</h3>
          <ul>{asleep.map((c) => <li key={c.id} data-team={c.team}>{c.source === 'custom' ? <button type="button" className="night__edit" title="Edit this character" onClick={() => openStudio({ id: c.id })}>{nameOf(c)}</button> : nameOf(c)}</li>)}</ul>
        </div>
      )}
    </section>
  )
}

export const NightView = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const setView = useStore((s) => s.setView)
  const [tab, setTab] = useState<NightKey>('firstNight')
  if (!doc.characterIds.length) {
    return <div className="night night--empty"><Empty title="No one to wake yet"><p>Add characters to your script and they line up here in the official night order. You can then move them.</p><Button variant="primary" onClick={() => setView('build')}>Add characters</Button></Empty></div>
  }
  return (
    <div className="night">
      <div className="night__tabs"><Segmented label="Night" options={NIGHTS} value={tab} onChange={setTab} /></div>
      <div className="night__cols">{NIGHTS.map((n) => <Night key={n.id} doc={doc} night={n} shown={tab === n.id} />)}</div>
    </div>
  )
}
