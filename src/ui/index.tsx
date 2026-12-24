/** Shared controls. Prefer these over one-off styles. */
import X from 'lucide-react/icons/x'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useStore } from '../store'
import './ui.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; /** Icon-only; pass aria-label (also used as tooltip). */ icon?: boolean }
export const Button = ({ variant = 'default', size = 'md', icon, className = '', ...rest }: ButtonProps): ReactNode => (
  <button type="button" title={icon ? rest['aria-label'] : undefined} {...rest} className={`btn btn--${variant} ${size === 'sm' ? 'btn--sm' : ''} ${icon ? 'btn--icon' : ''} ${className}`} />
)

interface FieldProps { label: string; value: string; onChange: (value: string) => void; max?: number; rows?: number; hint?: ReactNode; error?: string; placeholder?: string; autoFocus?: boolean; type?: string }
/** Labelled text input; a textarea when `rows` is set; shows a counter when `max` is set (does not truncate). */
export const Field = ({ label, value, onChange, max, rows, hint, error, placeholder, autoFocus, type }: FieldProps): ReactNode => {
  const id = useId()
  const shared = { id, value, placeholder, autoFocus, 'data-autofocus': autoFocus || undefined, className: 'input', 'aria-invalid': !!error || undefined, 'aria-describedby': hint || error ? `${id}-d` : undefined }
  return (
    <div className="field">
      <div className="field__head"><label htmlFor={id}>{label}</label>{max && <span className="field__count" data-over={value.length > max}>{value.length}/{max}</span>}</div>
      {rows ? <textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} /> : <input {...shared} type={type ?? 'text'} onChange={(e) => onChange(e.target.value)} />}
      {(error || hint) && <div id={`${id}-d`} className={error ? 'field__error' : 'field__hint'}>{error || hint}</div>}
    </div>
  )
}

export const Switch = ({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }): ReactNode => (
  <label className="switch"><input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>
)

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }): ReactNode {
  return <div className="seg" role="group" aria-label={label}>{options.map((o) => <button type="button" key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>
}

/** Native modal dialog: focus trap, Esc and top layer come from the platform. `onClose` fires for Esc, X and backdrop. */
export const Dialog = ({ title, onClose, children, footer, width = 520, height, closeOnBackdrop = true }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number | string; height?: number | string; closeOnBackdrop?: boolean }): ReactNode => {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => { const d = ref.current!; if (!d.open) { d.showModal(); d.querySelector<HTMLElement>('[data-autofocus]')?.focus() } return () => d.close() }, [])
  return (
    <dialog ref={ref} className="dialog" style={{ width, height }} aria-labelledby={heading} onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose() } }} onMouseDown={(e) => { if (closeOnBackdrop && e.target === ref.current) onClose() }}>
      <header className="dialog__head"><h2 id={heading}>{title}</h2><Button icon variant="ghost" aria-label="Close" onClick={onClose}><X size={18} /></Button></header>
      <div className="dialog__body">{children}</div>
      {footer && <footer className="dialog__foot">{footer}</footer>}
    </dialog>
  )
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }): ReactNode => <div className="empty"><h3>{title}</h3>{children}</div>

/** A manual popover keeps toasts above modal dialogs. */
export const Toasts = (): ReactNode => {
  const toasts = useStore((s) => s.toasts)
  const dismiss = useStore((s) => s.dismissToast)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (el.matches(':popover-open')) el.hidePopover()
    if (toasts.length) el.showPopover()
  }, [toasts])
  return (
    <div ref={ref} popover="manual" className="toasts" role="status">
      {toasts.map((t) => (
        <div key={t.id} className="toast" data-tone={t.tone}><span>{t.message}</span>
          {t.action && <Button size="sm" onClick={() => { t.action!.run(); dismiss(t.id) }}>{t.action.label}</Button>}
          <Button size="sm" icon variant="ghost" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={14} /></Button>
        </div>
      ))}
    </div>
  )
}
