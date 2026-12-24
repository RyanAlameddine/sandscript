import type { CharacterArt, CustomCharacter } from '@shared/types'
import Search from 'lucide-react/icons/search'
import Upload from 'lucide-react/icons/upload'
import { useMemo, useState, type ReactNode } from 'react'
import { TEAM_INK } from '../lib/art'
import { TEAM_INFO } from '../lib/data'
import { pickImage } from '../lib/platform'
import { Button, Field, Segmented } from '../ui'
import { GLYPHS } from './glyphs'
import { matches } from './logic'

export const INKS: { name: string; color: string }[] = [
  { name: 'Black', color: '#2b2118' }, { name: 'Blue', color: '#1f65a8' }, { name: 'Teal', color: '#1b7078' }, { name: 'Green', color: '#4c7a35' },
  { name: 'Gold', color: '#9a6d0e' }, { name: 'Rust', color: '#b0500f' }, { name: 'Red', color: '#8f1d1a' }, { name: 'Violet', color: '#6d3f8f' }
]
type Mode = 'glyph' | 'image' | 'url'
const MODES: { id: Mode; label: string }[] = [{ id: 'glyph', label: 'Symbols' }, { id: 'image', label: 'Your picture' }, { id: 'url', label: 'Web address' }]
const isHttp = (url: string): boolean => /^https?:\/\/\S+$/i.test(url.trim())

interface Props { draft: CustomCharacter; onArt: (art: CharacterArt) => void; onImage: (load: () => Promise<string | null>) => void; imageError: string; note?: string }

export const ArtPicker = ({ draft, onArt, onImage, imageError, note }: Props): ReactNode => {
  const { art, team } = draft
  const [mode, setMode] = useState<Mode>(art.kind === 'none' ? 'glyph' : art.kind)
  const [query, setQuery] = useState('')
  const [color, setColor] = useState<string | undefined>(art.kind === 'glyph' ? art.color : undefined)
  const [seen, setSeen] = useState(art)
  // A picture dropped or pasted anywhere in the studio brings its own tab forward.
  if (seen !== art) { setSeen(art); if (art.kind !== 'none' && art.kind !== mode) setMode(art.kind) }

  const ink = color ?? TEAM_INK[team]
  const found = useMemo(() => GLYPHS.filter((g) => matches(query, g.label, g.tags.join(' '))), [query])
  const recolor = (next: string | undefined): void => { setColor(next); if (art.kind === 'glyph') onArt({ kind: 'glyph', glyph: art.glyph, ...(next && { color: next }) }) }
  const urls = art.kind === 'url' ? art.urls : []
  const setUrl = (i: number, value: string): void => {
    const next = [0, 1, 2].map((k) => (k === i ? value : (urls[k] ?? '')))
    while (next.length && !next[next.length - 1].trim()) next.pop()
    onArt(next.length ? { kind: 'url', urls: next } : { kind: 'none' })
  }
  const side = TEAM_INFO[team].side
  const slots = side === 'none' ? ['Picture address', 'When good (optional)', 'When evil (optional)'] : ['Picture address', `When turned ${side === 'good' ? 'evil' : 'good'} (optional)`]
  const isInk = !color || INKS.some((x) => x.color === color)

  return (
    <div className="studio-art">
      <div className="studio-art__bar">
        <Segmented label="Kind of art" options={MODES} value={mode} onChange={setMode} />
        {art.kind !== 'none' && <Button size="sm" variant="ghost" onClick={() => onArt({ kind: 'none' })}>Remove art</Button>}
      </div>

      {mode === 'glyph' && <>
        <div className="studio-art__tools">
          <div className="studio-search"><Search size={15} aria-hidden="true" /><input className="input" type="search" aria-label="Search symbols" placeholder="Search symbols" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') } }} /></div>
          <div className="studio-inks" role="group" aria-label="Ink">
            <button type="button" aria-label={`${TEAM_INFO[team].name} colour`} title={`${TEAM_INFO[team].name} colour, follows the team`} aria-pressed={!color} onClick={() => recolor(undefined)} data-team-ink><i style={{ background: TEAM_INK[team] }} />Team</button>
            {INKS.map((x) => <button type="button" key={x.color} aria-label={x.name} title={x.name} aria-pressed={color === x.color} style={{ background: x.color }} onClick={() => recolor(x.color)} />)}
            <label className="studio-inks__any" title="Any colour" data-on={!isInk || undefined} style={isInk ? undefined : { background: color }}><input type="color" aria-label="Any colour" value={ink} onChange={(e) => recolor(e.target.value)} /></label>
          </div>
        </div>
        <div className="studio-glyphs" style={{ color: ink }}>
          {found.map((g) => {
            const on = art.kind === 'glyph' && art.glyph === g.id
            return <button type="button" key={g.id} data-glyph={g.id} aria-label={g.label} title={g.label} aria-pressed={on} onClick={() => onArt({ kind: 'glyph', glyph: g.id, ...(color && { color }) })}><svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: g.body }} /></button>
          })}
          {!found.length && <p>No symbol for “{query.trim()}”. Try another word, or use your own picture.</p>}
        </div>
      </>}

      {mode === 'image' && (
        <div className="studio-drop">
          <Upload size={20} aria-hidden="true" />
          <p>Drop or paste a picture anywhere in this window.<br /><span>A transparent PNG looks best on the token.</span></p>
          <Button onClick={() => onImage(pickImage)}>{art.kind === 'image' ? 'Choose another picture' : 'Choose a picture'}</Button>
        </div>
      )}

      {mode === 'url' && (
        <div className="studio-urls">
          {slots.map((label, i) => (
            <Field key={i} label={label} type="url" value={urls[i] ?? ''} placeholder="https://" onChange={(v) => setUrl(i, v)} error={urls[i]?.trim() && !isHttp(urls[i]) ? 'Use the full address of a picture, starting with https://' : undefined} />
          ))}
          <p className="field__hint">Pictures on the web show up in the official app too.</p>
        </div>
      )}
      {imageError && <p className="field__error" role="alert">{imageError}</p>}
      {note && mode !== 'url' && <p className="field__hint">{note}</p>}
    </div>
  )
}
