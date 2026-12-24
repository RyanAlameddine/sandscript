import type { CustomCharacter, NightKey, ScriptDoc } from '@shared/types'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { OFFICIAL_BY_ID } from '../lib/data'
import { Button, Field, Switch } from '../ui'
import { CharacterPicker, type PickerItem } from './CharacterPicker'
import { INFO_TOKENS, defaultWake, insertCustomToken, insertPiece, stepName, wakeAfter, wakeChoices, wakeNeighbours, wokenBefore, type Edit } from './logic'

const itemsFor = (night: NightKey): PickerItem[] => wakeChoices(night).map((id) => ({ id, name: stepName(id, (x) => OFFICIAL_BY_ID.get(x)), character: OFFICIAL_BY_ID.get(id) }))
const ITEMS = { firstNight: itemsFor('firstNight'), otherNight: itemsFor('otherNight') }

interface Props { doc: ScriptDoc; draft: CustomCharacter; night: NightKey; error?: string; warning?: string; onChange: (patch: Partial<CustomCharacter>) => void; onTouch: () => void }

export const NightFields = ({ doc, draft, night, error, warning, onChange, onTouch }: Props): ReactNode => {
  const first = night === 'firstNight'
  const textKey = first ? 'firstNightReminder' : 'otherNightReminder'
  const position = draft[night]
  const text = draft[textKey] ?? ''
  const [last, setLast] = useState(position)
  const box = useRef<HTMLDivElement>(null)
  const items = useMemo(() => {
    const on = new Set(doc.characterIds)
    return ITEMS[night].map((i) => (on.has(i.id) ? { ...i, note: 'On your script' } : i))
  }, [doc.characterIds, night])
  const near = useMemo(() => (position > 0 ? wakeNeighbours(doc, draft, night) : {}), [doc, draft, night, position])
  const pinned = !!draft.id && !!doc[night]?.includes(draft.id)

  const edit = (make: (text: string, start: number, end: number) => Edit): void => {
    const area = box.current!.querySelector('textarea')!
    const next = make(text, area.selectionStart, area.selectionEnd)
    flushSync(() => onChange({ [textKey]: next.text }))
    area.focus()
    area.setSelectionRange(next.start, next.end)
  }

  return (
    <div className="studio-wake" data-on={position > 0} data-night={night}>
      <Switch label={first ? 'Wakes on the first night' : 'Wakes on other nights'} checked={position > 0} onChange={(on) => { if (!on) setLast(position); onChange({ [night]: on ? last || defaultWake(draft.team, night) : 0 }) }} />
      {position > 0 && (
        <div className="studio-wake__body" ref={box}>
          <div>
            <CharacterPicker label="Wakes after" items={items} value={wokenBefore(position, night)} onPick={(id) => onChange({ [night]: wakeAfter(id, night) })} />
            <p className="field__hint">{pinned
              ? 'You arranged this night by hand, so it keeps its place there. Move it in Night order.'
              : near.before && <>On this script: after {near.before}{near.after ? `, before ${near.after}` : ''}.</>}</p>
          </div>
          <div onBlur={onTouch}>
            <Field label={first ? 'First night instructions' : 'Other nights instructions'} rows={3} max={500} value={text} error={error} hint={warning && <span className="studio-warn">{warning}</span>} placeholder={first ? 'Show the *YOU ARE* token…' : 'The character chooses a player. :reminder:'} onChange={(v) => onChange({ [textKey]: v })} />
          </div>
          <div className="studio-insert">
            <span>Insert</span>
            <Button size="sm" onClick={() => edit((t, a, b) => insertPiece(t, a, b, ':reminder:'))}><i className="studio-dot" aria-hidden="true" />Reminder token</Button>
            <select className="btn btn--sm" aria-label="Insert an info token" value="" onChange={(e) => { const v = e.target.value; edit((t, a, b) => (v === 'own' ? insertCustomToken(t, a, b) : insertPiece(t, a, b, `*${v}*`))) }}>
              <option value="" disabled hidden>Info token…</option>
              {INFO_TOKENS.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value="own">Write your own</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
export const nightPlace = (c: CustomCharacter, night: NightKey): string => stepName(wokenBefore(c[night], night), (x) => OFFICIAL_BY_ID.get(x))
