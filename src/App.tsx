import FileDown from 'lucide-react/icons/file-down'
import FilePlus2 from 'lucide-react/icons/file-plus-2'
import FolderOpen from 'lucide-react/icons/folder-open'
import Moon from 'lucide-react/icons/moon'
import Redo2 from 'lucide-react/icons/redo-2'
import Save from 'lucide-react/icons/save'
import Sun from 'lucide-react/icons/sun'
import Undo2 from 'lucide-react/icons/undo-2'
import { useEffect, useState, type ReactNode } from 'react'
import './App.css'
import { BuildView } from './build/BuildView'
import { NightView } from './night/NightView'
import { ExportDialog } from './output/ExportDialog'
import { readShareLink } from './output/share'
import { SheetView } from './output/SheetView'
import { readFile } from './lib/platform'
import { hasUnsavedWork, setDiscardGuard, startPersistence, useStore, type View } from './store'
import { CharactersView } from './studio/CharactersView'
import { Studio } from './studio/Studio'
import { Button, Dialog, Segmented, Toasts } from './ui'

const VIEWS: { id: View; label: string }[] = [
  { id: 'build', label: 'Build' }, { id: 'characters', label: 'My characters' }, { id: 'night', label: 'Night order' }, { id: 'sheet', label: 'Sheet' }
]

/** Two dunes under a moon. */
const Mark = (): ReactNode => (
  <svg className="bar__mark" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="16.5" cy="6.5" r="3.5" /><path d="M1 20c5-1 7-9 11-9 2 0 2 3 1 5s-3 3-4 4z" opacity=".6" /><path d="M9 20c5-1 6-6 9-6 2 0 3 4 5 6z" /></svg>
)

const inText = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.isContentEditable || t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea'))

/** Browser-reserved keys (Ctrl+N, Ctrl+T, Ctrl+W) are left alone. */
const onKey = (e: KeyboardEvent): void => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return
  const s = useStore.getState()
  const modal = !!s.studio || s.exportOpen || !!document.querySelector('dialog[open]')
  const run: Record<string, () => void> = {
    s: () => void s.saveProject(e.shiftKey), o: () => void s.openProject(), e: () => s.setExportOpen(true),
    f: () => { s.setView('build'); requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-search]')?.focus()) },
    z: () => (e.shiftKey ? s.redo() : s.undo()), y: () => s.redo()
  }
  const key = e.key.toLowerCase()
  if (!run[key]) return
  // In a text box, undo belongs to the text.
  if ((key === 'z' || key === 'y') && inText(e.target)) return
  e.preventDefault()
  if (!modal) run[key]()
}

export const App = (): ReactNode => {
  const s = useStore()
  const theme = s.settings.theme
  const [discard, setDiscard] = useState<(() => void) | null>(null)

  useEffect(() => {
    setDiscardGuard((proceed) => {
      const now = useStore.getState()
      if (hasUnsavedWork(now)) setDiscard(() => proceed)
      else proceed()
    })
    const stop = startPersistence()
    const warn = (e: BeforeUnloadEvent): void => { const now = useStore.getState(); if (now.studio || (now.storageFailed && hasUnsavedWork(now))) e.preventDefault() }
    const over = (e: DragEvent): void => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() }
    const drop = (e: DragEvent): void => {
      const file = e.dataTransfer?.files[0]
      if (!file || e.defaultPrevented) return
      e.preventDefault()
      if (/\.(json|sandscript)$/i.test(file.name)) void readFile(file).then(useStore.getState().openContent)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', warn)
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    const openShared = (): void => {
      const now = useStore.getState()
      try {
        const shared = readShareLink(location.hash)
        if (!shared) return
        const open = (): void => {
          now.loadDoc(shared, null, false)
          useStore.setState((n) => ({ view: 'build', library: { ...shared.customs, ...n.library } }))
        }
        if (hasUnsavedWork(now)) setDiscard(() => open)
        else open()
      } catch (e) { now.toast({ tone: 'error', message: (e as Error).message }) }
      // Otherwise a reload would open the link again over later edits.
      history.replaceState(null, '', location.pathname + location.search)
    }
    window.addEventListener('hashchange', openShared)
    if (useStore.getState().ready) openShared()
    else void useStore.getState().init().then(openShared)
    return () => {
      stop()
      window.removeEventListener('hashchange', openShared)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
    }
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { document.title = `${s.doc.meta.name.trim() || 'Untitled script'} · Sandscript` }, [s.doc.meta.name])

  if (!s.ready) return null
  return (
    <div className="app">
      <header className="bar">
        <div className="bar__left">
          <Mark />
          <input className="bar__name" aria-label="Script name" value={s.doc.meta.name} maxLength={50} spellCheck={false} placeholder="Name your script" onChange={(e) => s.setMeta({ name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          <span className="bar__dirty" data-failed={s.storageFailed && hasUnsavedWork(s)}>{!hasUnsavedWork(s) ? (s.handle ? 'Saved to file' : '') : s.storageFailed ? 'Not saved' : 'Kept in this browser'}</span>
        </div>
        <Segmented label="View" options={VIEWS} value={s.view} onChange={s.setView} />
        <div className="bar__right">
          <Button icon variant="ghost" aria-label="New script" onClick={s.newProject}><FilePlus2 size={17} /></Button>
          <Button icon variant="ghost" aria-label="Open or import (Ctrl+O)" onClick={() => void s.openProject()}><FolderOpen size={17} /></Button>
          <Button icon variant="ghost" aria-label="Save (Ctrl+S)" onClick={() => void s.saveProject()}><Save size={17} /></Button>
          <Button icon variant="ghost" aria-label="Undo (Ctrl+Z)" disabled={!s.past.length} onClick={s.undo}><Undo2 size={17} /></Button>
          <Button icon variant="ghost" aria-label="Redo (Ctrl+Y)" disabled={!s.future.length} onClick={s.redo}><Redo2 size={17} /></Button>
          <Button icon variant="ghost" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={() => s.setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</Button>
          <Button variant="primary" className="bar__export" aria-label="Export" onClick={() => s.setExportOpen(true)}><FileDown size={16} /><span>Export</span></Button>
        </div>
      </header>
      <main className="view">
        {s.view === 'build' && <BuildView />}
        {s.view === 'characters' && <CharactersView />}
        {s.view === 'night' && <NightView />}
        {s.view === 'sheet' && <SheetView />}
      </main>
      {s.studio && <Studio key={s.studio.original?.id ?? 'new'} />}
      {s.exportOpen && <ExportDialog />}
      {discard && (
        <Dialog title="Save your changes first?" width={440} onClose={() => setDiscard(null)} footer={<>
          <Button variant="danger" onClick={() => { setDiscard(null); discard() }}>Don't save</Button>
          <Button onClick={() => setDiscard(null)}>Cancel</Button>
          <Button variant="primary" onClick={async () => { if (await s.saveProject()) { setDiscard(null); discard() } }}>Save</Button>
        </>}><p>“{s.doc.meta.name || 'Untitled script'}” has changes that aren't saved to a file yet.</p></Dialog>
      )}
      <Toasts />
    </div>
  )
}
