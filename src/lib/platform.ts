/** Browser services: files, storage, clipboard. Pickers resolve to null on cancel and reject with a readable Error on failure. */
import { zipSync, strToU8 } from 'fflate'

export interface OpenedFile { name: string; content: string; handle: FileSystemFileHandle | null }

interface PickerWindow {
  showOpenFilePicker?: (o: object) => Promise<FileSystemFileHandle[]>
  showSaveFilePicker?: (o: object) => Promise<FileSystemFileHandle>
}
const pickers = (): PickerWindow => window as unknown as PickerWindow
const cancelled = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError'
export const safeName = (name: string): string => name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/[. ]+$/, '').trim() || 'script'

/** Absolute URL of a file in public/. Absolute so that it also works inside print iframes and generated images. */
export const asset = (path: string): string => (typeof document === 'undefined' ? `/${path}` : new URL(path, document.baseURI).href)

const pickWithInput = (accept: string): Promise<File | null> =>
  new Promise((done) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => done(input.files?.[0] ?? null)
    input.oncancel = () => done(null)
    input.click()
  })

export const readFile = async (file: File, handle: FileSystemFileHandle | null = null): Promise<OpenedFile> => ({ name: file.name, content: await file.text(), handle })

export const openFile = async (): Promise<OpenedFile | null> => {
  const picker = pickers().showOpenFilePicker
  if (!picker) {
    const file = await pickWithInput('.sandscript,.json')
    return file && readFile(file)
  }
  try {
    const [handle] = await picker({ types: [{ description: 'Scripts', accept: { 'application/json': ['.sandscript', '.json'] } }] })
    return await readFile(await handle.getFile(), handle)
  } catch (e) {
    if (cancelled(e)) return null
    throw e
  }
}

export const download = (name: string, data: Blob | string, type = 'application/json'): void => {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data)
  const a = document.createElement('a')
  a.href = url
  a.download = safeName(name)
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/** Writes in place where the browser allows it; otherwise downloads a copy. */
export const saveFile = async (name: string, content: string, handle: FileSystemFileHandle | null): Promise<{ handle: FileSystemFileHandle | null } | null> => {
  const picker = pickers().showSaveFilePicker
  if (!picker) { download(name, content); return { handle: null } }
  try {
    const target = handle ?? (await picker({ suggestedName: safeName(name), types: [{ description: 'Sandscript project', accept: { 'application/json': ['.sandscript'] } }] }))
    const stream = await target.createWritable()
    await stream.write(content)
    await stream.close()
    return { handle: target }
  } catch (e) {
    if (cancelled(e)) return null
    throw e
  }
}

const MAX_IMAGE = 8 * 1024 * 1024
/** Reads a picture and scales it to at most 512 px, so projects stay small. SVGs are rasterised, which also drops any scripts. */
export const imageToDataUrl = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.')
  if (file.size > MAX_IMAGE) throw new Error('That picture is over 8 MB.')
  const { rasterize } = await import('./art')
  const url = URL.createObjectURL(file)
  try { return await rasterize(url, 512) } catch { throw new Error('That picture could not be read.') } finally { URL.revokeObjectURL(url) }
}
export const pickImage = async (): Promise<string | null> => {
  const file = await pickWithInput('image/*')
  return file && imageToDataUrl(file)
}

export const dataUrlToBytes = (dataUrl: string): Uint8Array => Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0))
/** Values are text, or base64 data: URLs for binary files. */
export const downloadZip = (name: string, files: Record<string, string>): void => {
  const entries = Object.fromEntries(Object.entries(files).map(([path, v]) => [path, v.startsWith('data:') ? dataUrlToBytes(v) : strToU8(v)]))
  download(name, new Blob([zipSync(entries, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }))
}

export const copyText = async (text: string): Promise<void> => {
  // Missing on plain http:// pages.
  if (!navigator.clipboard) throw new Error("This browser doesn't allow copying here.")
  await navigator.clipboard.writeText(text)
}

/**
 * Small key-value store. IndexedDB, because embedded pictures outgrow localStorage, which is the fallback.
 * Browsers may close the database at any time (cleared site data, sleeping tabs), so a failed request is retried on a new connection.
 */
let opening: Promise<IDBDatabase> | undefined
const database = (): Promise<IDBDatabase> =>
  (opening ??= new Promise<IDBDatabase>((done, fail) => {
    const request = indexedDB.open('sandscript', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('kv')
    request.onsuccess = () => {
      const db = request.result
      db.onclose = () => { opening = undefined }
      db.onversionchange = () => { opening = undefined; db.close() }
      done(db)
    }
    request.onerror = () => fail(request.error)
  }).catch((e) => { opening = undefined; throw e }))

const request = async <T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const attempt = async (): Promise<T> => {
    const db = await database()
    return new Promise((done, fail) => {
      const tx = db.transaction('kv', mode)
      const result = run(tx.objectStore('kv'))
      tx.oncomplete = () => done(result.result)
      tx.onabort = tx.onerror = () => fail(tx.error ?? result.error)
    })
  }
  try { return await attempt() } catch { opening = undefined; return attempt() }
}

export type DataKey = 'library' | 'autosave' | 'settings'
const fallbackKey = (key: DataKey): string => `sandscript-${key}`
const fallback = (key: DataKey): string | null => { try { return localStorage.getItem(fallbackKey(key)) } catch { return null } }

export const loadData = async <T>(key: DataKey): Promise<T | null> => {
  // A fallback copy only exists when the database refused the latest save, so it is the newer one.
  const copy = fallback(key)
  if (copy) try { return JSON.parse(copy) as T } catch { /* unreadable: use the database */ }
  return ((await request('readonly', (store) => store.get(key))) as T | undefined) ?? null
}
export const saveData = async (key: DataKey, value: unknown): Promise<void> => {
  try {
    await request('readwrite', (store) => store.put(value, key))
    if (fallback(key) !== null) localStorage.removeItem(fallbackKey(key))
  } catch (e) {
    // Report the database's reason; localStorage's is nearly always just "full".
    try { localStorage.setItem(fallbackKey(key), JSON.stringify(value)) } catch { throw e }
  }
}
