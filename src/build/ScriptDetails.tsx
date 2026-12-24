import Plus from 'lucide-react/icons/plus'
import X from 'lucide-react/icons/x'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { Button, Dialog, Field, Switch } from '../ui'

const linkError = (url: string | undefined): string | undefined => (url?.trim() && !/^https?:\/\/\S+$/i.test(url.trim()) ? 'Use a web address that starts with https://' : undefined)

export const ScriptDetails = ({ onClose }: { onClose: () => void }): ReactNode => {
  const meta = useStore((s) => s.doc.meta)
  const set = useStore((s) => s.setMeta)
  const rules = meta.bootlegger
  const setRule = (i: number, text: string): void => set({ bootlegger: rules.map((r, n) => (n === i ? text : r)) })
  return (
    <Dialog title="Script details" onClose={onClose} width={540} footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      <div className="build-details">
        <Field label="Author" value={meta.author} max={50} onChange={(author) => set({ author })} />
        <fieldset>
          <legend>Homebrew rules</legend>
          <p>Rules every player should know, shown with the Bootlegger.</p>
          {rules.map((rule, i) => (
            <div className="build-details__rule" key={i}>
              <textarea className="input" rows={2} aria-label={`Rule ${i + 1}`} value={rule} autoFocus={!rule} onChange={(e) => setRule(i, e.target.value)} />
              <Button icon variant="ghost" aria-label={`Remove rule ${i + 1}`} onClick={() => set({ bootlegger: rules.filter((_, n) => n !== i) })}><X size={16} /></Button>
            </div>
          ))}
          {rules.length < 10 && <Button size="sm" onClick={() => set({ bootlegger: [...rules, ''] })}><Plus size={14} />Add a rule</Button>}
        </fieldset>
        <Field label="Almanac link" type="url" value={meta.almanac ?? ''} error={linkError(meta.almanac)} placeholder="https://" onChange={(v) => set({ almanac: v || undefined })} />
        <Field label="Logo image link" type="url" value={meta.logo ?? ''} error={linkError(meta.logo)} placeholder="https://" onChange={(v) => set({ logo: v || undefined })} />
        {meta.logo && <Switch label="Show the logo instead of the script name" checked={!!meta.hideTitle} onChange={(v) => set({ hideTitle: v || undefined })} />}
        <Field label="Background image link" type="url" value={meta.background ?? ''} error={linkError(meta.background)} placeholder="https://" hint="Logo and background appear in the official app." onChange={(v) => set({ background: v || undefined })} />
      </div>
    </Dialog>
  )
}
