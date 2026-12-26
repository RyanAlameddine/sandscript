/** App state. Components read with useStore(selector); all document changes go through `mutate`, which records undo. */
import type { Character, CustomCharacter, NightKey, PageSize, ScriptDoc, ScriptMeta, Team } from '@shared/types'
import { create } from 'zustand'
import { emptyDoc, getCharacter, newCustomCharacter, sortForSheet, uniqueId } from './lib/doc'
import { loadData, openFile, saveData, saveFile, type DataKey, type OpenedFile } from './lib/platform'
import { RESERVED_IDS, fromScriptJson, readProject } from './lib/scriptJson'

export type View = 'build' | 'characters' | 'night' | 'sheet'
export interface Settings { theme: 'dark' | 'light'; author: string; pageSize: PageSize; paperStyle: 'desert' | 'parchment' | 'plain'; sheetLook: 'classic' | 'fancy' | 'dune' }
export interface Toast { id: number; tone: 'info' | 'success' | 'error'; message: string; action?: { label: string; run: () => void } }
/** `original` is null for a new character. */
export interface StudioSession { original: CustomCharacter | null; draft: CustomCharacter; addToScript: boolean }

interface State {
  doc: ScriptDoc
  savedDoc: ScriptDoc
  /** The file being edited, where the browser supports writing in place. */
  handle: FileSystemFileHandle | null
  past: ScriptDoc[]
  future: ScriptDoc[]
  /** Homebrew available to every project ("My characters"). */
  library: Record<string, CustomCharacter>
  settings: Settings
  view: View
  /** Character shown in the Build inspector. */
  selectedId: string | null
  studio: StudioSession | null
  exportOpen: boolean
  toasts: Toast[]
  ready: boolean
  /** The browser refused the last attempt to keep work between visits. */
  storageFailed: boolean
}

interface Actions {
  /** Applies a document change. Calls sharing a `coalesce` key within 1.2 s form one undo step. */
  mutate(change: (doc: ScriptDoc) => ScriptDoc, coalesce?: string): void
  undo(): void
  redo(): void
  setMeta(patch: Partial<ScriptMeta>): void
  /** Works for official, project and library characters. */
  addCharacter(id: string, atIndex?: number): void
  removeCharacter(id: string): void
  toggleCharacter(id: string): void
  /** Replaces one team's order. */
  reorderTeam(team: Team, ids: string[]): void
  /** Sorts by the official sheet convention. */
  autoSort(): void
  clearScript(): void
  setNightOrder(night: NightKey, ids: string[] | undefined): void
  /** Opens the studio: blank, for an existing homebrew id, or seeded from any character. */
  openStudio(args?: { id?: string; team?: Team; duplicateOf?: string }): void
  closeStudio(): void
  /** Commits a studio draft to the project and the library. Returns the final id. */
  saveCustom(draft: CustomCharacter, options: { previousId?: string; addToScript?: boolean }): string
  /** Removes it from the project and the library. Offers undo. */
  deleteCustom(id: string): void
  select(id: string | null): void
  setView(view: View): void
  setExportOpen(open: boolean): void
  setSettings(patch: Partial<Settings>): void
  toast(toast: Omit<Toast, 'id'>): void
  dismissToast(id: number): void
  loadDoc(doc: ScriptDoc, handle: FileSystemFileHandle | null, saved?: boolean): void
  newProject(): void
  /** Opens a .sandscript project or an official script .json. */
  openProject(): Promise<void>
  /** Resolves true when the file was written. */
  saveProject(saveAs?: boolean): Promise<boolean>
  /** Loads .sandscript or official JSON text. */
  openContent(file: OpenedFile): void
  init(): Promise<void>
}
export type Store = State & Actions

let lastKey: string | undefined
let lastTime = 0
let toastId = 0
/** Counts opened documents, so a late "Undo" can't act on a different script. */
let session = 0
const initial = emptyDoc()
const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e))
const same = (a: string[] | undefined, b: string[] | undefined): boolean => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]))
const baseName = (name: string): string => name.replace(/\.[^.]+$/, '')

export const useStore = create<Store>()((set, get) => ({
  doc: initial, savedDoc: initial, handle: null, past: [], future: [], library: {},
  settings: { theme: 'dark', author: '', pageSize: 'A4', paperStyle: 'desert', sheetLook: 'classic' },
  view: 'build', selectedId: null, studio: null, exportOpen: false, toasts: [], ready: false, storageFailed: false,

  mutate(change, coalesce) {
    const { doc, past } = get()
    const next = change(doc)
    if (next === doc) return
    const now = Date.now()
    const merge = coalesce !== undefined && coalesce === lastKey && now - lastTime < 1200 && past.length > 0
    lastKey = coalesce
    lastTime = now
    set({ doc: next, past: merge ? past : [...past.slice(-99), doc], future: [] })
  },
  undo() {
    const { past, future, doc } = get()
    if (!past.length) return
    lastKey = undefined
    set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future] })
  },
  redo() {
    const { past, future, doc } = get()
    if (!future.length) return
    lastKey = undefined
    set({ doc: future[0], past: [...past, doc], future: future.slice(1) })
  },
  setMeta(patch) {
    // New scripts start with the last author name used.
    if (patch.author !== undefined) get().setSettings({ author: patch.author.trim() })
    const keys = Object.keys(patch) as (keyof ScriptMeta)[]
    get().mutate((doc) => (keys.every((k) => doc.meta[k] === patch[k]) ? doc : { ...doc, meta: { ...doc.meta, ...patch } }), `meta-${Object.keys(patch).join()}`)
  },
  addCharacter(id, atIndex) {
    const fromLibrary = get().library[id]
    get().mutate((doc) => {
      if (doc.characterIds.includes(id)) return doc
      const customs = !doc.customs[id] && fromLibrary ? { ...doc.customs, [id]: fromLibrary } : doc.customs
      const next = { ...doc, customs }
      if (!getCharacter(next, id)) return doc
      const characterIds = [...doc.characterIds]
      characterIds.splice(atIndex ?? characterIds.length, 0, id)
      return { ...next, characterIds }
    })
  },
  removeCharacter(id) {
    get().mutate((doc) => (doc.characterIds.includes(id) ? { ...doc, characterIds: doc.characterIds.filter((x) => x !== id) } : doc))
  },
  toggleCharacter(id) {
    if (get().doc.characterIds.includes(id)) get().removeCharacter(id)
    else get().addCharacter(id)
  },
  reorderTeam(team, ids) {
    get().mutate((doc) => {
      const current = doc.characterIds.filter((id) => getCharacter(doc, id)?.team === team)
      // Always the same set of characters, even if `ids` is out of date.
      const queue = [...new Set([...ids.filter((id) => current.includes(id)), ...current])]
      if (same(queue, current)) return doc
      return { ...doc, characterIds: doc.characterIds.map((id) => (current.includes(id) ? queue.shift()! : id)) }
    })
  },
  autoSort() {
    get().mutate((doc) => {
      const characterIds = sortForSheet(doc.characterIds.map((id) => getCharacter(doc, id)).filter((c): c is Character => !!c)).map((c) => c.id)
      return same(characterIds, doc.characterIds) ? doc : { ...doc, characterIds }
    })
  },
  clearScript() {
    get().mutate((doc) => (doc.characterIds.length ? { ...doc, characterIds: [], firstNight: undefined, otherNight: undefined } : doc))
    set({ selectedId: null })
  },
  setNightOrder(night, ids) {
    get().mutate((doc) => (same(doc[night], ids) ? doc : { ...doc, [night]: ids }))
  },
  openStudio({ id, team, duplicateOf } = {}) {
    const { doc, library } = get()
    const find = (x: string): Character | undefined => getCharacter(doc, x) ?? library[x]
    const existing = id ? (doc.customs[id] ?? library[id]) : undefined
    if (existing) return set({ studio: { original: existing, draft: structuredClone(existing), addToScript: false } })
    const seed = duplicateOf ? find(duplicateOf) : undefined
    const draft = newCustomCharacter(team ?? seed?.team)
    if (seed) Object.assign(draft, structuredClone(seed), { source: 'custom', id: '', name: seed.name, edition: undefined, updatedAt: Date.now() }, seed.source === 'official' ? { art: { kind: 'none' }, jinxes: [], firstNight: 0, otherNight: 0 } : {})
    set({ studio: { original: null, draft, addToScript: true } })
  },
  closeStudio: () => set({ studio: null }),
  saveCustom(draft, { previousId, addToScript }) {
    const { doc, library } = get()
    const taken = [...[...Object.keys(doc.customs), ...Object.keys(library)].filter((x) => x !== previousId), ...RESERVED_IDS]
    const id = uniqueId(draft.id || draft.name, taken)
    const character: CustomCharacter = { ...draft, id, updatedAt: Date.now() }
    const swap = (x: string): string => (x === previousId ? id : x)
    /** Puts the character in its old place and follows the rename in everyone else's jinxes. */
    const place = (all: Record<string, CustomCharacter>): Record<string, CustomCharacter> => {
      const follow = (c: CustomCharacter): CustomCharacter =>
        previousId !== id && c.jinxes.some((j) => j.id === previousId) ? { ...c, jinxes: c.jinxes.map((j) => ({ ...j, id: swap(j.id) })) } : c
      const entries = Object.entries(all).map(([key, c]) => (key === previousId ? [id, character] : [key, follow(c)]) as [string, CustomCharacter])
      return { ...Object.fromEntries(entries), [id]: character }
    }
    get().mutate((d) => {
      const characterIds = d.characterIds.map(swap)
      if (addToScript && !characterIds.includes(id)) characterIds.push(id)
      return { ...d, customs: place(d.customs), characterIds, firstNight: d.firstNight?.map(swap), otherNight: d.otherNight?.map(swap) }
    })
    set({ library: place(library), selectedId: id })
    return id
  },
  deleteCustom(id) {
    const { doc, library, selectedId } = get()
    const character = doc.customs[id] ?? library[id]
    if (!character) return
    const wasOnScript = doc.characterIds.indexOf(id)
    const wasInDoc = !!doc.customs[id]
    const deletedIn = session
    get().mutate((d) => {
      if (!d.customs[id]) return d
      const customs = { ...d.customs }
      delete customs[id]
      return { ...d, customs, characterIds: d.characterIds.filter((x) => x !== id) }
    })
    const next = { ...library }
    delete next[id]
    set({ library: next, selectedId: selectedId === id ? null : selectedId })
    get().toast({
      tone: 'info', message: `Deleted ${character.name || 'character'}.`,
      action: { label: 'Undo', run: () => {
        // Ctrl+Z may have restored it already, or a new character may have taken the id.
        set((s) => (s.library[id] ? s : { library: { ...s.library, [id]: s.doc.customs[id] ?? character } }))
        if (wasInDoc && deletedIn === session) get().mutate((d) => {
          if (d.customs[id]) return d
          const characterIds = [...d.characterIds]
          if (wasOnScript >= 0 && !characterIds.includes(id)) characterIds.splice(wasOnScript, 0, id)
          return { ...d, customs: { ...d.customs, [id]: character }, characterIds }
        })
      } }
    })
  },
  select: (selectedId) => set({ selectedId }),
  setView: (view) => set({ view }),
  setExportOpen: (exportOpen) => set({ exportOpen }),
  setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  toast(toast) {
    const id = ++toastId
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id }] }))
    setTimeout(() => get().dismissToast(id), toast.action || toast.tone === 'error' ? 8000 : 4000)
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  loadDoc(doc, handle, saved = true) {
    lastKey = undefined
    session++
    set({ doc, savedDoc: saved ? doc : initial, handle, past: [], future: [], selectedId: null, studio: null, exportOpen: false })
  },
  newProject() {
    guard(() => { get().loadDoc(emptyDoc(get().settings.author), null); set({ view: 'build' }) })
  },
  async openProject() {
    try {
      const file = await openFile()
      if (file) get().openContent(file)
    } catch (e) { get().toast({ tone: 'error', message: `Couldn't open the file. ${errorText(e)}` }) }
  },
  openContent(file) {
    try {
      let doc: ScriptDoc
      const isScript = /^\s*\[/.test(file.content)
      let warnings: string[] = []
      if (isScript) {
        ({ doc, warnings } = fromScriptJson(file.content, baseName(file.name)))
      } else doc = readProject(file.content)
      guard(() => {
        get().loadDoc(doc, isScript ? null : file.handle, !isScript)
        set((s) => ({ view: 'build', library: { ...doc.customs, ...s.library } }))
        if (warnings.length) get().toast({ tone: 'info', message: warnings.length === 1 ? warnings[0] : `Imported with ${warnings.length} notes. ${warnings[0]}` })
        else if (isScript) get().toast({ tone: 'success', message: `Imported ${doc.characterIds.length} characters.` })
      })
    } catch (e) { get().toast({ tone: 'error', message: `Couldn't open ${file.name}. ${errorText(e)}` }) }
  },
  async saveProject(saveAs = false) {
    const { doc, handle } = get()
    try {
      const written = await saveFile(`${doc.meta.name.trim() || 'Untitled script'}.sandscript`, JSON.stringify(doc, null, 2), saveAs ? null : handle)
      if (!written) return false
      set({ handle: written.handle, savedDoc: doc })
      get().toast({ tone: 'success', message: 'Saved.' })
      return true
    } catch (e) {
      get().toast({ tone: 'error', message: `Couldn't save. ${errorText(e)}` })
      return false
    }
  },
  async init() {
    const read = <T>(key: DataKey): Promise<T | null> => loadData<T>(key).catch(() => null)
    const [library, settings, autosave] = await Promise.all([
      read<Record<string, CustomCharacter>>('library'), read<Partial<Settings>>('settings'), read<{ doc: unknown; dirty: boolean }>('autosave')
    ])
    set((s) => ({ library: library ?? {}, settings: { ...s.settings, ...settings } }))
    let restored = false
    if (autosave?.doc) {
      try { get().loadDoc(readProject(JSON.stringify(autosave.doc)), null, !autosave.dirty); restored = true } catch { /* unreadable autosave: start fresh */ }
    }
    if (!restored) get().loadDoc(emptyDoc(get().settings.author), null)
    set({ ready: true })
  }
}))

export const isDirty = (s: Store): boolean => s.doc !== s.savedDoc
/** Set by App: asks before discarding unsaved work, then runs `proceed`. */
let guard = (proceed: () => void): void => proceed()
export const setDiscardGuard = (fn: typeof guard): void => { guard = fn }

/** True when leaving the current script would lose work that isn't in a file. */
export const hasUnsavedWork = (s: Store): boolean => isDirty(s) && s.doc.characterIds.length + Object.keys(s.doc.customs).length > 0

/** Persists library, settings and an autosave in this browser. Call once. Returns a stop function. */
export const startPersistence = (): (() => void) => {
  const pending = new Map<DataKey, () => unknown>()
  let timer: ReturnType<typeof setTimeout> | undefined
  /** What the browser refused to store. Every later save tries these again. */
  const failed = new Map<DataKey, () => unknown>()
  const flush = (): void => {
    clearTimeout(timer)
    if (pending.size) for (const [key, value] of failed) if (!pending.has(key)) pending.set(key, value)
    for (const [key, value] of pending) {
      saveData(key, value()).then(() => failed.delete(key), (e: unknown) => {
        const full = e instanceof DOMException && e.name === 'QuotaExceededError'
        console.warn('Sandscript could not store', key, e)
        if (!failed.size) useStore.getState().toast({
          tone: 'error',
          message: full ? "This browser's storage is full, so your work isn't being kept. Save it to a file." : "This browser is blocking storage, so your work isn't being kept. Save it to a file.",
          action: { label: 'Save to a file', run: () => void useStore.getState().saveProject() }
        })
        failed.set(key, value)
      }).finally(() => { if (useStore.getState().storageFailed !== failed.size > 0) useStore.setState({ storageFailed: failed.size > 0 }) })
    }
    pending.clear()
  }
  const later = (key: DataKey, value: () => unknown): void => { pending.set(key, value); clearTimeout(timer); timer = setTimeout(flush, 300) }
  const onHide = (): void => { if (document.visibilityState === 'hidden') flush() }
  document.addEventListener('visibilitychange', onHide)
  // Other open tabs share "My characters"; without this, the last tab to save would drop the others' work.
  const channel = new BroadcastChannel('sandscript-library')
  let received: State['library'] | undefined
  channel.onmessage = (e: MessageEvent<State['library']>) => { received = e.data; useStore.setState({ library: e.data }) }
  const stop = useStore.subscribe((s, prev) => {
    if (!s.ready) return
    if (s.library !== prev.library && s.library !== received) channel.postMessage(s.library)
    if (s.library !== prev.library) later('library', () => useStore.getState().library)
    if (s.settings !== prev.settings) later('settings', () => useStore.getState().settings)
    if (s.doc !== prev.doc || s.savedDoc !== prev.savedDoc) later('autosave', () => { const n = useStore.getState(); return { doc: n.doc, dirty: isDirty(n) } })
  })
  return () => { stop(); flush(); channel.close(); document.removeEventListener('visibilitychange', onHide) }
}

// Read by tests/e2e and handy in devtools. The page only ever runs our own code.
;(globalThis as { __store?: unknown }).__store = useStore
