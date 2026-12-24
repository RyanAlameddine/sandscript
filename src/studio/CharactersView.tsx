import { TEAMS, type CustomCharacter, type Team } from '@shared/types'
import Check from 'lucide-react/icons/check'
import Copy from 'lucide-react/icons/copy'
import FolderInput from 'lucide-react/icons/folder-input'
import Plus from 'lucide-react/icons/plus'
import Search from 'lucide-react/icons/search'
import Trash2 from 'lucide-react/icons/trash-2'
import { useMemo, useState, type ReactNode } from 'react'
import { Ability, nameOf } from '../build/text'
import { artUrl, rasterize } from '../lib/art'
import { OFFICIAL, TEAM_INFO } from '../lib/data'
import { parseProject } from '../lib/doc'
import { download, openFile } from '../lib/platform'
import { fromScriptJson } from '../lib/scriptJson'
import { useStore } from '../store'
import { Button } from '../ui'
import { Token } from '../ui/Token'
import { CharacterPicker } from './CharacterPicker'
import { GLYPHS } from './glyphs'
import { allHomebrew, charactersToJson, matches, mergeImported } from './logic'
import './studio.css'

const STARTERS: { glyph: string; team: Team }[] = [
  { glyph: 'worm', team: 'demon' }, { glyph: 'flower', team: 'townsfolk' }, { glyph: 'knives', team: 'minion' }, { glyph: 'moons', team: 'outsider' }, { glyph: 'crown', team: 'traveller' }, { glyph: 'mouse', team: 'townsfolk' }
]
const SEEDS = OFFICIAL.map((c) => ({ id: c.id, name: c.name, character: c, note: TEAM_INFO[c.team].name })).sort((a, b) => a.name.localeCompare(b.name))
const plural = (n: number, one = 'character'): string => `${n} ${one}${n === 1 ? '' : 's'}`

const importCharacters = async (): Promise<void> => {
  const { toast } = useStore.getState()
  try {
    const file = await openFile()
    if (!file) return
    const doc = /^\s*\[/.test(file.content) ? fromScriptJson(file.content).doc : parseProject(file.content)
    const incoming = Object.values(doc.customs)
    if (!incoming.length) return toast({ tone: 'info', message: 'That script only has official characters, so there was nothing to add.' })
    const s = useStore.getState()
    const { added, skipped } = mergeImported({ ...s.library, ...s.doc.customs }, incoming)
    useStore.setState({ library: { ...s.library, ...Object.fromEntries(added.map((c) => [c.id, c])) } })
    toast({ tone: added.length ? 'success' : 'info', message: !added.length ? 'You already have all of those characters.' : `Added ${plural(added.length)}.${skipped ? ` You already had ${skipped}.` : ''}` })
  } catch (e) { toast({ tone: 'error', message: `Couldn't import. ${e instanceof Error ? e.message : ''}` }) }
}

const exportCharacters = async (characters: CustomCharacter[]): Promise<void> => {
  const { toast, settings } = useStore.getState()
  const embedded: Record<string, string> = {}
  let missing = 0
  await Promise.all(characters.map(async (c) => {
    if (c.art.kind !== 'glyph' && c.art.kind !== 'image') return
    try { embedded[c.id] = await rasterize(artUrl(c), 512) } catch { missing++ }
  }))
  const json = charactersToJson(characters, embedded, settings.author)
  download(`${characters.length === 1 ? nameOf(characters[0]) : 'My characters'}.json`, JSON.stringify(json, null, 2))
  toast({ tone: 'success', message: `Exported ${plural(characters.length)}.${missing ? ` ${plural(missing, 'picture')} could not be included.` : ''}` })
}

const Welcome = (): ReactNode => {
  const openStudio = useStore((s) => s.openStudio)
  const start = (glyph: string, team: Team): void => {
    openStudio({ team })
    useStore.setState((s) => (s.studio ? { studio: { ...s.studio, draft: { ...s.studio.draft, art: { kind: 'glyph', glyph } } } } : s))
  }
  return (
    <div className="studio-welcome">
      <div>
        <h1>Invent your first character</h1>
        <p>Give it a name, a team and an ability. Characters you make are kept here, ready for any script.</p>
        <div className="studio-starters" role="group" aria-label="Start from a symbol">
          {STARTERS.map(({ glyph, team }) => {
            const label = GLYPHS.find((g) => g.id === glyph)!.label
            return <button type="button" key={glyph} data-starter={glyph} aria-label={`Start with ${label}`} onClick={() => start(glyph, team)}><Token size={84} character={{ ...BLANK, team, art: { kind: 'glyph', glyph } }} />{label}</button>
          })}
        </div>
        <div className="studio-welcome__row">
          <Button variant="primary" onClick={() => openStudio()}><Plus size={16} />New character</Button>
          <Button onClick={() => void importCharacters()}><FolderInput size={16} />Import from a file</Button>
        </div>
        <div className="studio-welcome__seed"><CharacterPicker label="Or start from an official character" items={SEEDS} placeholder="Find a character to rework" onPick={(id) => openStudio({ duplicateOf: id })} /></div>
      </div>
    </div>
  )
}
const BLANK: CustomCharacter = { source: 'custom', id: '', name: '', team: 'townsfolk', ability: '', firstNight: 0, otherNight: 0, reminders: [], setup: false, jinxes: [], art: { kind: 'none' }, updatedAt: 0 }

export const CharactersView = (): ReactNode => {
  const library = useStore((s) => s.library)
  const customs = useStore((s) => s.doc.customs)
  const scriptIds = useStore((s) => s.doc.characterIds)
  const { openStudio, toggleCharacter, addCharacter, deleteCustom } = useStore.getState()
  const [query, setQuery] = useState('')
  const [team, setTeam] = useState<Team | ''>('')
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())

  const all = useMemo(() => allHomebrew(library, customs), [library, customs])
  const on = useMemo(() => new Set(scriptIds), [scriptIds])
  const counts = useMemo(() => all.reduce<Partial<Record<Team, number>>>((n, c) => ({ ...n, [c.team]: (n[c.team] ?? 0) + 1 }), {}), [all])
  const shown = useMemo(() => all.filter((c) => (!team || c.team === team) && matches(query, c.name, c.ability, TEAM_INFO[c.team].name, c.edition, c.notes)), [all, team, query])
  const chosen = all.filter((c) => picked.has(c.id))

  if (!all.length) return <div className="studio-gallery"><Welcome /></div>

  const stopPicking = (): void => { setPicking(false); setPicked(new Set()) }
  const togglePick = (id: string): void => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })

  return (
    <div className="studio-gallery">
      <header className="studio-gallery__head">
        <h1>My characters<span>{all.length}</span></h1>
        <Button variant="ghost" onClick={() => void importCharacters()}>Import</Button>
        <Button variant="ghost" onClick={() => void exportCharacters(all)}>Export all</Button>
        <Button variant="primary" onClick={() => openStudio()}><Plus size={16} />New character</Button>
      </header>
      <div className="studio-gallery__tools">
        <div className="studio-search"><Search size={15} aria-hidden="true" /><input className="input" type="search" aria-label="Search my characters" placeholder="Search names and abilities" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <select className="btn" aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value as Team | '')}>
          <option value="">All teams</option>
          {TEAMS.filter((t) => counts[t] || t === team).map((t) => <option key={t} value={t}>{TEAM_INFO[t].plural} ({counts[t] ?? 0})</option>)}
        </select>
        {!picking && <Button variant="ghost" onClick={() => setPicking(true)}>Select</Button>}
      </div>
      <div className="studio-gallery__scroll">
        {!shown.length && <div className="studio-nothing"><p>None of your characters match.</p><Button onClick={() => { setQuery(''); setTeam('') }}>Show all</Button></div>}
        <ul className="studio-list">
          {shown.map((c) => (
            <li key={c.id} className="studio-item" data-team={c.team} data-id={c.id} data-picked={picking && picked.has(c.id) || undefined}>
              <button type="button" className="studio-item__open" aria-label={picking ? `Select ${nameOf(c)}` : `Edit ${nameOf(c)}`} aria-pressed={picking ? picked.has(c.id) : undefined} onClick={() => (picking ? togglePick(c.id) : openStudio({ id: c.id }))} />
              <Token character={c} size={88} />
              {picking && <span className="studio-check"><Check size={15} strokeWidth={3} /></span>}
              <div className="studio-item__text">
                <h2>{nameOf(c)}</h2>
                <div className="studio-item__meta"><b>{TEAM_INFO[c.team].name}</b>{on.has(c.id) && ', on this script'}</div>
                <p><Ability text={c.ability} /></p>
                {!picking && <div className="studio-item__actions">
                  <Button size="sm" onClick={() => toggleCharacter(c.id)}>{on.has(c.id) ? 'Remove from script' : 'Add to script'}</Button>
                  <Button size="sm" icon variant="ghost" aria-label={`Duplicate ${nameOf(c)}`} onClick={() => openStudio({ duplicateOf: c.id })}><Copy size={14} /></Button>
                  <Button size="sm" icon variant="ghost" aria-label={`Delete ${nameOf(c)}`} onClick={() => deleteCustom(c.id)}><Trash2 size={14} /></Button>
                </div>}
              </div>
            </li>
          ))}
        </ul>
      </div>
      {picking && (
        <div className="studio-pickbar" role="group" aria-label="Selected characters">
          <span>{picked.size ? `${picked.size} selected` : 'Choose characters'}</span>
          <Button variant="ghost" onClick={stopPicking}>Cancel</Button>
          <Button variant="ghost" onClick={() => setPicked(new Set(shown.map((c) => c.id)))}>Select all</Button>
          <Button disabled={!chosen.some((c) => !on.has(c.id))} onClick={() => { chosen.forEach((c) => addCharacter(c.id)); stopPicking() }}>Add to script</Button>
          <Button variant="primary" disabled={!chosen.length} onClick={() => { void exportCharacters(chosen); stopPicking() }}>Export selected</Button>
        </div>
      )}
    </div>
  )
}
