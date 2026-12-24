/** The main screen: library, script and inspector around one drag-and-drop context. */
import {
  closestCenter, DndContext, DragOverlay, KeyboardSensor, MouseSensor, pointerWithin, TouchSensor, useSensor, useSensors,
  type Announcements, type CollisionDetection, type DragEndEvent, type DragMoveEvent, type DragStartEvent, type KeyboardCoordinateGetter, type Modifier
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Character, Team } from '@shared/types'
import { useEffect, useState, type ReactNode } from 'react'
import { getCharacter } from '../lib/doc'
import { useStore } from '../store'
import { Segmented } from '../ui'
import { Token } from '../ui/Token'
import { Board, RowFace } from './Board'
import './build.css'
import { Inspector, InspectorSheet } from './Inspector'
import { Library } from './Library'
import { follow, useBuild, useNarrow, usePanes, type DropSpot } from './state'
import { nameOf } from './text'

interface DragData { kind: 'library' | 'row'; id: string; team: Team }
type Holder = { data: { current?: unknown } } | null
const dataOf = (x: Holder): DragData | undefined => x?.data.current as DragData | undefined
const find = (id: string): Character | undefined => { const s = useStore.getState(); return getCharacter(s.doc, id) ?? s.library[id] }
const teamIds = (team: Team): string[] => { const { doc } = useStore.getState(); return doc.characterIds.filter((id) => getCharacter(doc, id)?.team === team) }

/** Characters only ever land among their own team. */
const collide: CollisionDetection = (args) => {
  const drag = dataOf(args.active)!
  const rows = args.droppableContainers.filter((c) => dataOf(c)?.kind === 'row' && dataOf(c)?.team === drag.team)
  if (drag.kind === 'row') return closestCenter({ ...args, droppableContainers: rows })
  const board = pointerWithin({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.id === 'board') })
  return board.length && rows.length ? closestCenter({ ...args, droppableContainers: rows }) : board
}

const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const all = args.context.droppableContainers
  const team = dataOf(args.context.active)?.team
  const own = { get: (id: string) => all.get(id), getEnabled: () => all.getEnabled().filter((c) => dataOf(c)?.kind === 'row' && dataOf(c)?.team === team) }
  return sortableKeyboardCoordinates(event, { ...args, context: { ...args.context, droppableContainers: own as unknown as typeof all } })
}

/** Script rows slide vertically; a library token is held by its middle. */
const steer: Modifier = ({ active, activatorEvent, draggingNodeRect: box, transform }) => {
  if (dataOf(active)?.kind === 'row') return { ...transform, x: 0 }
  const point = activatorEvent && 'touches' in activatorEvent ? (activatorEvent as TouchEvent).touches[0] : (activatorEvent as MouseEvent | null)
  if (!point || !box) return transform
  return { ...transform, x: transform.x + point.clientX - box.left - box.width / 2, y: transform.y + point.clientY - box.top - box.height / 2 }
}

const spotFor = ({ active, over }: DragMoveEvent | DragEndEvent): DropSpot | null => {
  const drag = dataOf(active)
  if (drag?.kind !== 'library' || !over) return null
  const target = dataOf(over)
  if (target?.kind !== 'row') return { team: drag.team, id: null, after: false }
  const box = active.rect.current.translated
  return { team: drag.team, id: target.id, after: !!box && box.top + box.height / 2 > over.rect.top + over.rect.height / 2 }
}

const nameFor = (x: Holder): string => { const c = dataOf(x) && find(dataOf(x)!.id); return c ? nameOf(c) : 'the script' }
const position = (over: Holder): string => { const d = dataOf(over); const ids = d ? teamIds(d.team) : []; return d ? `position ${ids.indexOf(d.id) + 1} of ${ids.length}` : 'the script' }
const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${nameFor(active)}.`,
  onDragOver: ({ active, over }) => (over ? `${nameFor(active)} is over ${position(over)}.` : undefined),
  onDragEnd: ({ active, over }) => (over ? `${nameFor(active)} dropped at ${position(over)}.` : `${nameFor(active)} was put back.`),
  onDragCancel: ({ active }) => `${nameFor(active)} was put back.`
}
const instructions = { draggable: 'Press space to pick up, use the up and down arrows to move, space to drop, and escape to cancel.' }

export const BuildView = (): ReactNode => {
  const narrow = useNarrow()
  const panes = usePanes()
  const pane = useBuild((s) => s.pane)
  const sheet = useBuild((s) => s.sheet)
  const count = useStore((s) => s.doc.characterIds.length)
  const [dragging, setDragging] = useState<DragData | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates })
  )

  useEffect(() => {
    // Ctrl+F focuses the search box (see App); make sure it is on screen first.
    const onFind = (e: KeyboardEvent): void => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') useBuild.setState({ pane: 'library' }) }
    window.addEventListener('keydown', onFind, true)
    return () => { window.removeEventListener('keydown', onFind, true); useBuild.setState({ sheet: false, drop: null }) }
  }, [])

  const setDrop = (next: DropSpot | null): void => {
    const now = useBuild.getState().drop
    if (now?.id !== next?.id || now?.after !== next?.after || now?.team !== next?.team) useBuild.setState({ drop: next })
  }
  const stop = (): void => { setDragging(null); setDrop(null) }
  const onDragEnd = (e: DragEndEvent): void => {
    const drag = dataOf(e.active)!
    const target = dataOf(e.over)
    const spot = spotFor(e)
    stop()
    const { doc, addCharacter, reorderTeam } = useStore.getState()
    if (drag.kind === 'library') {
      if (!spot) return
      addCharacter(drag.id, spot.id ? doc.characterIds.indexOf(spot.id) + (spot.after ? 1 : 0) : undefined)
      follow(drag.id)
    } else if (target && target.id !== drag.id) {
      const ids = teamIds(drag.team)
      reorderTeam(drag.team, arrayMove(ids, ids.indexOf(drag.id), ids.indexOf(target.id)))
    }
  }
  const held = dragging && find(dragging.id)

  return (
    <DndContext sensors={sensors} collisionDetection={collide} modifiers={[steer]} accessibility={{ announcements, screenReaderInstructions: instructions }}
      autoScroll={{ canScroll: (el) => el.hasAttribute('data-board') }}
      onDragStart={(e: DragStartEvent) => setDragging(dataOf(e.active)!)} onDragMove={(e) => setDrop(spotFor(e))} onDragEnd={onDragEnd} onDragCancel={stop}>
      <div className="build" data-pane={panes ? pane : undefined}>
        {panes && <div className="build-panes"><Segmented label="Show" value={pane} onChange={(p) => useBuild.setState({ pane: p })} options={[{ id: 'library', label: 'Library' }, { id: 'script', label: `Script (${count})` }]} /></div>}
        <Library />
        <Board />
        {!narrow && <Inspector />}
      </div>
      {narrow && sheet && <InspectorSheet />}
      <DragOverlay dropAnimation={dragging?.kind === 'row' ? { duration: 160, easing: 'ease-out' } : null}>
        {held && (dragging.kind === 'row'
          ? <div className="build-held-row"><div className="build-row build-row--held" data-team={held.team}><span className="build-row__grip" /><span className="build-row__main"><RowFace character={held} /></span><span className="build-row__remove" /></div></div>
          : <div className="build-held"><Token character={held} size={64} /></div>)}
      </DragOverlay>
    </DndContext>
  )
}
