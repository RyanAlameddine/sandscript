/** The selected character, or what to look at before exporting. */
import X from 'lucide-react/icons/x'
import type { Character } from '@shared/types'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { artUrl } from '../lib/art'
import { OFFICIAL_BY_ID, TEAM_INFO } from '../lib/data'
import { activeJinxes, getCharacter, type ActiveJinx } from '../lib/doc'
import { checkerAvailable, checkScript, loadChecker, type CheckResult } from '../lib/scriptCheck'
import { validate, type Issue } from '../lib/validate'
import { useStore } from '../store'
import { Button } from '../ui'
import { Token } from '../ui/Token'
import { originOf } from './Library'
import { inspect, useBuild } from './state'
import { Ability, nameOf, NightText } from './text'

const Reminders = ({ character: c }: { character: Character }): ReactNode => {
  const counts = new Map<string, number>()
  for (const r of [...c.reminders, ...(c.remindersGlobal ?? [])]) if (r.trim()) counts.set(r, (counts.get(r) ?? 0) + 1)
  if (!counts.size) return null
  return (
    <section><h3>Reminder tokens</h3>
      <ul className="build-reminders">{[...counts].map(([text, n]) => <li key={text}><span className="build-reminders__disc"><img src={artUrl(c)} alt="" loading="lazy" /></span>{text}{n > 1 && ` ×${n}`}</li>)}</ul>
    </section>
  )
}

const JinxRow = ({ jinx: { a, b, reason }, from }: { jinx: ActiveJinx; from?: string }): ReactNode => {
  const others = from ? [a.id === from ? b : a] : [a, b]
  return (
    <li className="build-jinx">
      <span className="build-jinx__who">{others.map((c) => <button type="button" key={c.id} data-team={c.team} onClick={() => inspect(c.id)}><Token character={c} size={30} />{nameOf(c)}</button>)}</span>
      <p>{reason}</p>
    </li>
  )
}

const Details = ({ character: c }: { character: Character }): ReactNode => {
  const doc = useStore((s) => s.doc)
  const { toggleCharacter, openStudio } = useStore.getState()
  const on = doc.characterIds.includes(c.id)
  const jinxes = useMemo(() => {
    const withIt = on ? doc : { ...doc, characterIds: [...doc.characterIds, c.id], customs: c.source === 'custom' ? { ...doc.customs, [c.id]: c } : doc.customs }
    return activeJinxes(withIt).filter((j) => j.a.id === c.id || j.b.id === c.id)
  }, [doc, c, on])
  const first = c.firstNightReminder?.trim()
  const other = c.otherNightReminder?.trim()
  return (
    <article className="build-character" data-team={c.team}>
      <div className="build-character__token"><Token character={c} size={156} showName /></div>
      <h2>{nameOf(c)}</h2>
      <p className="build-character__kind"><b>{TEAM_INFO[c.team].name}</b> {originOf(c)}</p>
      <p className="build-character__ability"><Ability text={c.ability} /></p>
      <div className="build-character__actions">
        <Button variant={on ? 'default' : 'primary'} onClick={() => toggleCharacter(c.id)}>{on ? 'Remove' : 'Add to script'}</Button>
        {c.source === 'custom' && <Button onClick={() => openStudio({ id: c.id })}>Edit</Button>}
        <Button onClick={() => openStudio({ duplicateOf: c.id })}>Make a variant</Button>
      </div>
      {jinxes.length > 0 && <section><h3>{on ? 'Jinxes on this script' : 'Would be jinxed with'}</h3><ul>{jinxes.map((j) => <JinxRow key={j.a.id + j.b.id} jinx={j} from={c.id} />)}</ul></section>}
      {first && <section><h3>First night</h3><p><NightText text={first} /></p></section>}
      {other && <section><h3>Other nights</h3><p><NightText text={other} /></p></section>}
      <Reminders character={c} />
      {c.flavor?.trim() && <section><h3>Flavour</h3><p className="build-character__flavor">{c.flavor}</p></section>}
    </article>
  )
}

const SEVERITY: [Issue['severity'], string][] = [['error', 'Must fix'], ['warning', 'Worth checking'], ['info', 'Suggestions']]

const CHECKS: [CheckResult['severity'], string][] = [['error', 'Problems'], ['warning', 'Warnings'], ['note', 'Notes']]

/** Results of the BOTC Script Checker, in its own words. They never block an export. */
const ScriptCheck = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(checkerAvailable() ? 'ready' : 'loading')
  const load = (): void => { setStatus('loading'); void loadChecker().then((ok) => setStatus(ok ? 'ready' : 'failed')) }
  useEffect(() => { if (!checkerAvailable()) load() }, [])
  const results = useMemo(() => (status === 'ready' ? checkScript(doc) : []), [doc, status])
  if (!doc.characterIds.length) return null
  return (
    <div className="build-check">
      <h2>Script check</h2>
      <p className="build-check__source">By <a href="https://github.com/botcscriptcheck/botcscriptcheck.github.io" target="_blank" rel="noreferrer">BOTC Script Checker</a>. Advice only; you can always export.</p>
      {status === 'loading' && <p className="build-overview__clear">Loading the checker…</p>}
      {status === 'failed' && <><p className="build-overview__clear">The checker couldn't load. Check your connection.</p><Button size="sm" onClick={load}>Try again</Button></>}
      {status === 'ready' && !results.length && <p className="build-overview__clear">Nothing found.</p>}
      {CHECKS.map(([severity, label]) => {
        const items = results.filter((r) => r.severity === severity)
        return items.length > 0 && <section key={severity}><h3 data-severity={severity}>{label}</h3><ul className="build-check__list">{items.map((r, i) => <li key={i}>{r.message}</li>)}</ul></section>
      })}
    </div>
  )
}

const Overview = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const { addCharacter, openStudio } = useStore.getState()
  const issues = useMemo(() => validate(doc), [doc])
  const jinxes = useMemo(() => activeJinxes(doc), [doc])
  return (
    <div className="build-overview">
      <h2>Before you export</h2>
      {!issues.length && <p className="build-overview__clear">{doc.characterIds.length ? 'Nothing to fix.' : 'Anything the export needs will be listed here. Select a character to see its details.'}</p>}
      {SEVERITY.map(([severity, label]) => {
        const items = issues.filter((i) => i.severity === severity)
        return items.length > 0 && <section key={severity}><h3 data-severity={severity}>{label}</h3><ul className="build-issues">{items.map((i) => (
          <li key={i.id}>
            <p>{i.message}</p>
            {i.addId && <Button size="sm" onClick={() => addCharacter(i.addId!)}>Add the {OFFICIAL_BY_ID.get(i.addId)?.name ?? i.addId}</Button>}
            {i.characterId && <Button size="sm" onClick={() => openStudio({ id: i.characterId })}>Edit</Button>}
          </li>
        ))}</ul></section>
      })}
      {jinxes.length > 0 && <section><h3>{jinxes.length === 1 ? '1 jinx' : `${jinxes.length} jinxes`}</h3><ul>{jinxes.map((j) => <JinxRow key={j.a.id + j.b.id} jinx={j} />)}</ul></section>}
      <ScriptCheck />
    </div>
  )
}

export const Inspector = ({ onClose }: { onClose?: () => void }): ReactNode => {
  const selectedId = useStore((s) => s.selectedId)
  const character = useStore((s) => (selectedId ? (getCharacter(s.doc, selectedId) ?? s.library[selectedId]) : undefined))
  const close = onClose ?? (character ? () => useStore.getState().select(null) : undefined)
  const scroller = useRef<HTMLElement>(null)
  useEffect(() => { scroller.current!.scrollTop = 0 }, [character?.id])
  return (
    <aside className="build-inspector" ref={scroller} aria-label={character ? 'Character details' : 'Before you export'}>
      {close && <Button icon variant="ghost" className="build-inspector__close" aria-label="Close details" onClick={close}><X size={18} /></Button>}
      {character ? <Details key={character.id} character={character} /> : <Overview />}
    </aside>
  )
}

/** The inspector as a modal side sheet. The platform handles focus and Esc. */
export const InspectorSheet = (): ReactNode => {
  const ref = useRef<HTMLDialogElement>(null)
  const close = (): void => useBuild.setState({ sheet: false })
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className="build-drawer" aria-label="Details" onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); close() } }} onMouseDown={(e) => { if (e.target === ref.current) close() }}>
      <Inspector onClose={close} />
    </dialog>
  )
}
