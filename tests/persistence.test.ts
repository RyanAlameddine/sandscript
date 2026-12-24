import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newCustomCharacter } from '@/lib/doc'
import { hasUnsavedWork, isDirty, setDiscardGuard, useStore } from '@/store'
import type { CustomCharacter } from '@shared/types'

const s = () => useStore.getState()
const draft = (name: string, patch: Partial<CustomCharacter> = {}): CustomCharacter => ({ ...newCustomCharacter(), name, ability: 'Does things.', ...patch })
const file = (name: string, content: unknown) => ({ name, content: typeof content === 'string' ? content : JSON.stringify(content), handle: null })

beforeEach(() => {
  vi.useFakeTimers()
  setDiscardGuard((go) => go())
  useStore.setState({ library: {}, toasts: [] })
  s().newProject()
})

describe('undo', () => {
  it('merges typing into one step, and separates pauses, other fields and typing after an undo', () => {
    s().setMeta({ name: 'A' }); s().setMeta({ name: 'AB' })
    expect(s().past).toHaveLength(1)
    s().setMeta({ author: 'Me' })
    expect(s().past).toHaveLength(2)
    vi.advanceTimersByTime(1300)
    s().setMeta({ author: 'Me!' })
    expect(s().past).toHaveLength(3)
    s().undo(); s().setMeta({ author: 'You' })
    expect(s().past).toHaveLength(3)
    s().undo(); s().undo(); s().undo()
    expect(s().doc.meta.name).toBe('Untitled script')
    s().redo()
    expect(s().doc.meta.name).toBe('AB')
  })
  it('records nothing when nothing changed', () => {
    s().addCharacter('imp')
    const before = s().doc
    s().setMeta({ name: before.meta.name }); s().autoSort(); s().reorderTeam('demon', ['imp']); s().setNightOrder('firstNight', undefined); s().removeCharacter('nobody'); s().addCharacter('imp')
    expect(s().doc).toBe(before)
    expect(s().past).toHaveLength(1)
  })
  it('is clean again after undoing back to the saved state', () => {
    s().addCharacter('imp')
    expect(isDirty(s())).toBe(true)
    s().undo()
    expect(isDirty(s())).toBe(false)
  })
})

describe('homebrew', () => {
  it('follows a rename everywhere, in the script and in the library', () => {
    const a = s().saveCustom(draft('Sand Rider'), { addToScript: true })
    s().saveCustom(draft('Friend', { jinxes: [{ id: a, reason: 'R' }] }), { addToScript: true })
    s().setNightOrder('firstNight', ['dusk', a, 'dawn'])
    const b = s().saveCustom({ ...s().doc.customs[a], id: '', name: 'Dune Rider' }, { previousId: a })
    expect(b).toBe('dunerider')
    expect(s().doc.characterIds).toEqual([b, 'friend'])
    expect(s().doc.firstNight).toEqual(['dusk', b, 'dawn'])
    for (const all of [s().doc.customs, s().library]) {
      expect(Object.keys(all)).toEqual([b, 'friend'])
      expect(all.friend.jinxes[0].id).toBe(b)
    }
    s().undo()
    expect(s().doc.characterIds).toEqual([a, 'friend'])
  })
  it('never takes an official, reserved or used id', () => {
    const names = ['Imp', 'Dawn', 'constructor', 'Twin', 'Twin', '沙']
    expect(names.map((n) => s().saveCustom(draft(n), {}))).toEqual(['imp2', 'dawn2', 'constructor2', 'twin', 'twin2', 'character'])
  })
  it('comes back in place when a delete is undone', () => {
    s().addCharacter('imp')
    const id = s().saveCustom(draft('Rider'), { addToScript: true })
    s().addCharacter('chef')
    s().deleteCustom(id)
    expect(s().library[id]).toBeUndefined()
    s().toasts.at(-1)!.action!.run()
    expect(s().doc.characterIds).toEqual(['imp', id, 'chef'])
    expect(s().library[id].name).toBe('Rider')
  })
  it('is not duplicated by Ctrl+Z followed by the undo button', () => {
    const id = s().saveCustom(draft('Rider'), { addToScript: true })
    s().deleteCustom(id)
    const { run } = s().toasts.at(-1)!.action!
    s().undo(); run()
    expect(s().doc.characterIds).toEqual([id])
    expect(s().library[id]).toBeDefined()
  })
  it('is not put into another script by a late undo', () => {
    const id = s().saveCustom(draft('Rider'), { addToScript: true })
    s().deleteCustom(id)
    const { run } = s().toasts.at(-1)!.action!
    s().newProject(); run()
    expect(s().doc.characterIds).toEqual([])
    expect(s().library[id]).toBeDefined()
  })
  it('is copied from the library into a new script', () => {
    const id = s().saveCustom(draft('Rider'), {})
    s().newProject()
    expect(s().doc.customs).toEqual({})
    s().addCharacter(id)
    expect(s().doc.customs[id].name).toBe('Rider')
  })
})

describe('reordering', () => {
  it('never loses or repeats characters, even with an outdated list', () => {
    for (const id of ['chef', 'imp', 'empath', 'monk']) s().addCharacter(id)
    s().reorderTeam('townsfolk', ['monk', 'gone', 'monk', 'chef'])
    expect(s().doc.characterIds).toEqual(['monk', 'imp', 'chef', 'empath'])
  })
})

describe('files', () => {
  it('opens a project clean and an import unsaved', () => {
    s().saveCustom(draft('Rider'), { addToScript: true })
    const saved = s().doc
    s().newProject()
    s().openContent(file('a.sandscript', saved))
    expect(s().doc).toEqual(saved)
    expect(isDirty(s())).toBe(false)
    s().openContent(file('My script.json', ['imp', 'chef']))
    expect(s().doc.meta.name).toBe('My script')
    expect(hasUnsavedWork(s())).toBe(true)
    expect(s().past).toEqual([])
  })
  it('adds a file’s homebrew to the library without replacing mine', () => {
    const id = s().saveCustom(draft('Rider', { notes: 'Mine' }), {})
    s().openContent(file('x.json', [{ id, name: 'Rider', team: 'demon', ability: 'Other.' }, { id: 'extra', name: 'Extra', team: 'demon', ability: 'Extra.' }]))
    expect(s().library[id].notes).toBe('Mine')
    expect(s().library.extra).toBeDefined()
    expect(s().doc.customs[id].ability).toBe('Other.')
  })
  it('leaves the current script alone when a file is unreadable', () => {
    s().addCharacter('imp')
    const before = s().doc
    for (const bad of ['', 'x', '{}', 'null', '[]', '[1]', '{"meta":1,"characterIds":[]}']) s().openContent(file('bad.json', bad))
    expect(s().doc).toBe(before)
    expect(s().toasts.at(-1)!.tone).toBe('error')
  })
  it('stays dirty when saving is cancelled or fails, and is clean when it works', async () => {
    s().addCharacter('imp')
    const pick = vi.fn().mockRejectedValueOnce(new DOMException('', 'AbortError')).mockRejectedValueOnce(new Error('Disk full.'))
    vi.stubGlobal('window', { showSaveFilePicker: pick })
    expect(await s().saveProject()).toBe(false)
    expect(s().toasts).toHaveLength(0)
    expect(await s().saveProject()).toBe(false)
    expect(s().toasts.at(-1)!.message).toContain('Disk full')
    expect(isDirty(s())).toBe(true)
    const write = vi.fn()
    // An edit made while the file is being written isn't in the file.
    pick.mockResolvedValueOnce({ createWritable: async () => { s().addCharacter('chef'); return { write, close: async () => undefined } } })
    expect(await s().saveProject()).toBe(true)
    expect(JSON.parse(write.mock.calls[0][0]).characterIds).toEqual(['imp'])
    expect(isDirty(s())).toBe(true)
    vi.unstubAllGlobals()
  })
})
