import { TEAMS, type CustomCharacter, type NightKey } from '@shared/types'
import ChevronRight from 'lucide-react/icons/chevron-right'
import Copy from 'lucide-react/icons/copy'
import Trash2 from 'lucide-react/icons/trash-2'
import X from 'lucide-react/icons/x'
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from 'react'
import { Ability, NightText } from '../build/text'
import { TEAM_INK, artUrl } from '../lib/art'
import { OFFICIAL, OFFICIAL_BY_ID, TEAM_INFO, normalizeId } from '../lib/data'
import { getCharacter, uniqueId } from '../lib/doc'
import { imageToDataUrl } from '../lib/platform'
import { useStore, type StudioSession } from '../store'
import { Button, Dialog, Field, Switch } from '../ui'
import { Token } from '../ui/Token'
import { ArtPicker } from './ArtPicker'
import { CharacterPicker, type PickerItem } from './CharacterPicker'
import { NightFields, nightPlace } from './NightFields'
import { ReminderFields } from './ReminderFields'
import { allHomebrew, fieldProblems, hasSetupText, isChanged, parseSpecial, seedWaking, type FieldKey } from './logic'
import './studio.css'

const REMINDERS = ['Dead', 'Poisoned', 'Drunk', 'Protected', 'Chosen', 'No ability']

/** Remounts the form for each session, including "Save and create another". */
export const Studio = (): ReactNode => {
  const session = useStore((s) => s.studio)
  const [round, setRound] = useState(0)
  return session && <Form key={round} session={session} onAnother={() => { useStore.getState().openStudio({ team: session.draft.team }); setRound(round + 1) }} />
}

const Section = ({ title, summary, open, children }: { title: string; summary?: string; open?: boolean; children: ReactNode }): ReactNode => {
  // Decided once: typing must not fold or unfold a section.
  const [initial] = useState(!!open)
  return <details className="studio-more" open={initial}><summary><ChevronRight size={15} aria-hidden="true" /><h3>{title}</h3>{summary && <span>{summary}</span>}</summary><div>{children}</div></details>
}

const Form = ({ session, onAnother }: { session: StudioSession; onAnother: () => void }): ReactNode => {
  const { original } = session
  const doc = useStore((s) => s.doc)
  const library = useStore((s) => s.library)
  const { saveCustom, deleteCustom, closeStudio, toast } = useStore.getState()
  const [start] = useState(() => (original ? session.draft : seedWaking(session.draft)))
  const [draft, setDraft] = useState(start)
  const [special, setSpecial] = useState(() => (start.special?.length ? JSON.stringify(start.special, null, 2) : ''))
  const [toScript, setToScript] = useState(session.addToScript)
  const [touched, setTouched] = useState<ReadonlySet<FieldKey>>(new Set())
  const [showAll, setShowAll] = useState(!!original)
  const [imageError, setImageError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [leaving, setLeaving] = useState<(() => void) | null>(null)
  const form = useRef<HTMLDivElement>(null)

  const set = (patch: Partial<CustomCharacter>): void => setDraft((d) => ({ ...d, ...patch }))
  const touch = (key: FieldKey): void => { if (!touched.has(key)) setTouched(new Set([...touched, key])) }

  const problems = useMemo(() => fieldProblems(doc, draft), [doc, draft])
  const shown = (key: FieldKey, severity: 'error' | 'warning'): string | undefined => ((showAll || touched.has(key)) && problems[key]?.severity === severity ? problems[key]!.text : undefined)
  const errorFor = (key: FieldKey): string | undefined => shown(key, 'error')
  const warningFor = (key: FieldKey): string | undefined => shown(key, 'warning')
  const parsed = useMemo(() => parseSpecial(special), [special])
  const changed = isChanged(start, draft) || special !== (start.special?.length ? JSON.stringify(start.special, null, 2) : '')
  const unfinished = !!draft.name.trim() && Object.values(problems).some((p) => p.severity === 'error')

  const homebrew = useMemo(() => allHomebrew(library, doc.customs), [library, doc.customs])
  const finalId = useMemo(() => uniqueId(draft.id || draft.name, homebrew.map((c) => c.id).filter((x) => x !== original?.id)), [draft.id, draft.name, homebrew, original])
  const onScript = !!original && doc.characterIds.includes(original.id)

  const jinxItems = useMemo((): PickerItem[] => {
    const used = new Set(draft.jinxes.map((j) => j.id))
    return [...homebrew.filter((c) => c.id !== original?.id), ...OFFICIAL].filter((c) => !used.has(c.id))
      .map((c) => ({ id: c.id, name: c.name || 'Unnamed character', character: c, note: doc.characterIds.includes(c.id) ? 'On your script' : undefined }))
      .sort((a, b) => Number(!!b.note) - Number(!!a.note) || a.name.localeCompare(b.name))
  }, [homebrew, draft.jinxes, doc.characterIds, original])

  const leave = (then: () => void): void => { if (changed) setLeaving(() => then); else then() }

  const save = (another = false): void => {
    const reveal = (selector: string): void => {
      setShowAll(true)
      requestAnimationFrame(() => {
        const el = form.current?.querySelector<HTMLElement>(selector)
        const more = el?.closest('details')
        if (more) more.open = true
        el?.focus()
      })
    }
    if (!draft.name.trim()) return reveal('[data-field=name] input')
    if (parsed.error) return reveal('[data-field=special] textarea')
    const clean: CustomCharacter = { ...draft, name: draft.name.trim(), special: parsed.value, jinxes: draft.jinxes.filter((j) => j.id) }
    saveCustom(clean, { previousId: original?.id, addToScript: toScript })
    toast({ tone: 'success', message: !unfinished ? `Saved ${clean.name}.` : !clean.ability.trim() ? `Saved ${clean.name} as a draft. It still needs an ability.` : `Saved ${clean.name} as a draft. Some text is too long for the official app.` })
    if (another) onAnother()
    else closeStudio()
  }

  // The dialog focuses its Close button when it opens; the name is where work starts.
  useEffect(() => { form.current?.querySelector<HTMLElement>(original ? '[data-field=ability]' : '[data-field=name] input')?.focus({ preventScroll: true }) }, [original])

  useEffect(() => { if (leaving) document.querySelector<HTMLElement>('[data-keep]')?.focus() }, [leaving])

  const latest = useRef(save)
  latest.current = save
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (document.querySelectorAll('dialog[open]').length > 1) return
        // Commits text still sitting in a field, such as a half-added reminder.
        const field = document.activeElement
        if (field instanceof HTMLElement) { field.blur(); field.focus() }
        requestAnimationFrame(() => latest.current())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const loadImage = async (load: () => Promise<string | null>): Promise<void> => {
    setImageError('')
    try { const dataUrl = await load(); if (dataUrl) set({ art: { kind: 'image', dataUrl } }) } catch (e) { setImageError(e instanceof Error ? e.message : 'That picture could not be read.') }
  }
  const onPaste = (e: ClipboardEvent): void => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (file) { e.preventDefault(); void loadImage(() => imageToDataUrl(file)) }
  }
  const onDrop = (e: DragEvent): void => {
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) { e.preventDefault(); void loadImage(() => imageToDataUrl(file)) }
  }

  const duplicate = (): void => {
    const copy: CustomCharacter = { ...structuredClone(draft), id: '', name: draft.name.trim() ? `${draft.name.trim()} copy` : '', updatedAt: Date.now() }
    useStore.setState({ studio: { original: null, draft: copy, addToScript: false } })
  }

  const jinxed = (id: string): PickerItem['character'] => getCharacter(doc, id) ?? library[id]
  const detailCount = [draft.flavor, draft.notes].filter((t) => t?.trim()).length
  const preview = { ...draft, name: draft.name.trim() || 'Unnamed', ability: draft.ability.trim() }

  return <>
    <Dialog title={original ? `Edit ${original.name || 'character'}` : 'New character'} width="min(1120px, 100vw - 48px)" height="min(880px, 100dvh - 48px)" closeOnBackdrop={false} onClose={() => leave(closeStudio)}
      footer={<div className="studio-foot">
        {original && <div className="studio-foot__more">
          <Button variant="ghost" onClick={() => leave(duplicate)}><Copy size={15} /><span>Duplicate</span></Button>
          <Button variant="ghost" onClick={() => { closeStudio(); deleteCustom(original.id) }}><Trash2 size={15} /><span>Delete</span></Button>
        </div>}
        {!onScript && <Switch label="Add to script" checked={toScript} onChange={setToScript} />}
        {!original && <Button aria-label="Save and create another" onClick={() => save(true)}>Save and <span className="studio-wide">create another</span><span className="studio-narrow">new</span></Button>}
        <Button variant="primary" data-save onClick={() => save()}>{unfinished ? <>Save <span className="studio-wide">as </span>draft</> : 'Save'}</Button>
      </div>}>
      <div className="studio" data-dragging={dragging || undefined} onPaste={onPaste} onDrop={onDrop} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}>
        <aside className="studio-preview" aria-label="Preview">
          <div className="studio-preview__token"><Token character={preview} size={264} showName showAbility /></div>
          <div className="studio-preview__small"><Token character={preview} size={92} showName /></div>
          <div className="studio-paper">
            <div className="studio-paper__row">
              <img key={artUrl(draft)} src={artUrl(draft)} alt="" data-fill={draft.art.kind === 'none' ? undefined : draft.art.kind} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
              <div><h4 style={{ color: TEAM_INK[draft.team] }}>{preview.name}</h4><p>{preview.ability ? <Ability text={preview.ability} /> : <em>The ability will read like this on the player sheet.</em>}</p></div>
            </div>
            {(['firstNight', 'otherNight'] as NightKey[]).filter((n) => draft[n] > 0).map((n) => {
              const text = (n === 'firstNight' ? draft.firstNightReminder : draft.otherNightReminder)?.trim()
              return <div key={n} className="studio-paper__night"><h5>{n === 'firstNight' ? 'First night' : 'Other nights'}<span>after {nightPlace(draft, n)}</span></h5><p>{text ? <NightText text={text} /> : <em>No instructions yet.</em>}</p></div>
            })}
          </div>
        </aside>

        <div className="studio-form" ref={form}>
          <section className="studio-group">
            <div data-field="name" onBlur={() => { if (draft.name !== start.name) touch('name') }}><Field label="Name" value={draft.name} max={30} placeholder="Sandrider" error={errorFor('name')} onChange={(name) => set({ name })} /></div>
            <div className="field">
              <div className="field__head" id="studio-team">Team</div>
              <div className="studio-teams" role="radiogroup" aria-labelledby="studio-team">
                {TEAMS.map((t) => <label key={t} data-team={t}><input type="radio" name="studio-team" checked={draft.team === t} onChange={() => set({ team: t })} /><span>{TEAM_INFO[t].name}</span></label>)}
              </div>
            </div>
            <div data-field="ability" tabIndex={-1} onBlur={() => { if (draft.ability !== start.ability) touch('ability') }}><Field label="Ability" rows={4} max={250} value={draft.ability} error={errorFor('ability')} placeholder="Each night*, choose a player: if they are evil, they learn that you rode the worm. [+1 Outsider]" onChange={(ability) => set({ ability })} /></div>
            <div className="studio-setup">
              <Switch label="Changes setup" checked={draft.setup} onChange={(setup) => set({ setup })} />
              {!draft.setup && hasSetupText(draft.ability)
                ? <p>The ability has [setup text]. <button type="button" className="studio-link" onClick={() => set({ setup: true })}>Turn this on</button></p>
                : <p className="field__hint">For abilities that change which characters are in play. Put that part in [brackets].</p>}
            </div>
          </section>

          <section className="studio-group">
            <h3>Art</h3>
            <ArtPicker draft={draft} imageError={imageError} note={problems.art?.text} onArt={(art) => { setImageError(''); set({ art }) }} onImage={(load) => void loadImage(load)} />
          </section>

          <section className="studio-group">
            <h3>At night</h3>
            <NightFields doc={doc} draft={draft} night="firstNight" error={errorFor('firstText')} warning={warningFor('firstText')} onChange={set} onTouch={() => { if (draft.firstNightReminder !== start.firstNightReminder) touch('firstText') }} />
            <NightFields doc={doc} draft={draft} night="otherNight" error={errorFor('otherText')} warning={warningFor('otherText')} onChange={set} onTouch={() => { if (draft.otherNightReminder !== start.otherNightReminder) touch('otherText') }} />
          </section>

          <section className="studio-group">
            <h3>Reminder tokens</h3>
            <ReminderFields label="Tokens the Storyteller can place" items={draft.reminders} max={30} suggestions={REMINDERS} error={problems.reminders?.text} onChange={(reminders) => set({ reminders })} />
          </section>

          <div className="studio-group studio-group--more">
            <Section title="Flavour and notes" summary={detailCount ? undefined : 'Optional'} open={detailCount > 0}>
              <div onBlur={() => touch('flavor')}><Field label="Flavour text" rows={2} max={500} value={draft.flavor ?? ''} error={errorFor('flavor')} placeholder="A line the character might say" onChange={(flavor) => set({ flavor })} /></div>
              <Field label="Private notes" rows={3} value={draft.notes ?? ''} hint="Only you see these. They are never exported to the script file." onChange={(notes) => set({ notes })} />
            </Section>
            <Section title="Jinxes" summary={draft.jinxes.length ? String(draft.jinxes.length) : 'Special rules with another character'} open={draft.jinxes.length > 0}>
              {draft.jinxes.map((j, i) => {
                const other = jinxed(j.id)
                const name = other?.name || j.id
                return (
                  <div className="studio-jinx" key={j.id}>
                    {other ? <Token character={other} size={44} /> : <span />}
                    <Field label={name} rows={2} value={j.reason} placeholder={`What changes when the ${name} is also on the script`} onChange={(reason) => set({ jinxes: draft.jinxes.map((x, k) => (k === i ? { ...x, reason } : x)) })} />
                    <Button icon variant="ghost" aria-label={`Remove the jinx with ${name}`} onClick={() => set({ jinxes: draft.jinxes.filter((_, k) => k !== i) })}><X size={16} /></Button>
                  </div>
                )
              })}
              <CharacterPicker label="Add a jinx with" items={jinxItems} placeholder="Find a character" onPick={(id) => {
                set({ jinxes: [...draft.jinxes, { id, reason: OFFICIAL_BY_ID.has(id) ? '' : (jinxed(id) as CustomCharacter | undefined)?.jinxes?.find((j) => j.id === original?.id)?.reason ?? '' }] })
                requestAnimationFrame(() => [...form.current!.querySelectorAll<HTMLElement>('.studio-jinx textarea')].pop()?.focus())
              }} />
            </Section>
            <Section title="Advanced" summary="Id, edition, app features">
              <div className="studio-pair">
                <Field label="Id" value={draft.id} placeholder={finalId} hint={draft.id && finalId !== draft.id ? `That id is taken. It will be saved as ${finalId}.` : 'Names the character in script files. Made from the name if left empty.'} onChange={(id) => set({ id: normalizeId(id) })} />
                <Field label="Edition" value={draft.edition ?? ''} placeholder="None" hint="A label for a set of characters." onChange={(edition) => set({ edition: edition.slice(0, 50) || undefined })} />
              </div>
              <ReminderFields label="Global reminder tokens" items={draft.remindersGlobal ?? []} max={25} hint="Available even when this character is not in play." onChange={(remindersGlobal) => set({ remindersGlobal })} />
              <div data-field="special"><Field label="App features (JSON)" rows={special ? 6 : 2} value={special} error={parsed.error} placeholder='[{ "type": "selection", "name": "bag-disabled" }]' hint="The “special” list from the official script format." onChange={setSpecial} /></div>
            </Section>
          </div>
        </div>
      </div>
    </Dialog>
    {leaving && (
      <Dialog title="Discard your changes?" width={420} onClose={() => setLeaving(null)} footer={<>
        <Button variant="danger" onClick={() => { const go = leaving; setLeaving(null); go() }}>Discard changes</Button>
        <Button variant="primary" data-keep onClick={() => setLeaving(null)}>Keep editing</Button>
      </>}><p>What you changed on {draft.name.trim() || 'this character'} hasn't been saved.</p></Dialog>
    )}
  </>
}
