import X from 'lucide-react/icons/x'
import { useId, useState, type ReactNode } from 'react'
import { Button } from '../ui'

interface Props { label: string; items: string[]; max: number; hint?: string; error?: string; suggestions?: string[]; onChange: (items: string[]) => void }

/** Reminder tokens as removable chips. The same text may appear more than once, as on official characters. */
export const ReminderFields = ({ label, items, max, hint, error, suggestions = [], onChange }: Props): ReactNode => {
  const id = useId()
  const [text, setText] = useState('')
  const over = text.trim().length > max
  const full = items.length >= 20
  const add = (value: string): void => { const t = value.trim(); if (t && t.length <= max && !full) { onChange([...items, t]); setText('') } }
  const problem = over ? `Keep it to ${max} characters.` : error
  return (
    <div className="field studio-reminders">
      <div className="field__head"><label htmlFor={id}>{label}</label>{text.length > 15 && <span className="field__count" data-over={over}>{text.trim().length}/{max}</span>}</div>
      {items.length > 0 && (
        <ul>{items.map((r, i) => <li key={`${i}-${r}`} data-over={r.length > max || undefined}><span>{r}</span><button type="button" aria-label={`Remove ${r}`} onClick={() => onChange(items.filter((_, k) => k !== i))}><X size={13} /></button></li>)}</ul>
      )}
      <div className="studio-reminders__add">
        <input id={id} className="input" value={text} disabled={full} placeholder={full ? 'That is all 20 tokens' : 'Text on the token'} aria-invalid={over || undefined} aria-describedby={problem || hint ? `${id}-d` : undefined}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(text) } }} onBlur={() => add(text)} />
        <Button disabled={!text.trim() || over || full} onClick={() => add(text)}>Add</Button>
      </div>
      {!items.length && !text && suggestions.length > 0 && <div className="studio-suggest">{suggestions.map((s) => <button type="button" key={s} onClick={() => add(s)}>{s}</button>)}</div>}
      {(problem || hint) && <div id={`${id}-d`} className={problem ? 'field__error' : 'field__hint'}>{problem || hint}</div>}
    </div>
  )
}
