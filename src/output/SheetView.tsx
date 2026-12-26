import type { PageSize } from '@shared/types'
import Download from 'lucide-react/icons/download'
import ImageDown from 'lucide-react/icons/image-down'
import Minus from 'lucide-react/icons/minus'
import Plus from 'lucide-react/icons/plus'
import Printer from 'lucide-react/icons/printer'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { Button, Empty, Segmented } from '../ui'
import type { PaperStyle } from './doc-css'
import { PAPER } from './doc-flow'
import { downloadOfficialPdf, downloadPictures } from './export-files'
import { officialPages, type OfficialKind, type OfficialPages, type SheetLook } from './official'
import { DOCUMENT_NAMES, buildDocument, mendPictures, printDocument, type DocumentKind } from './documents'
import { LOOKS } from './looks'
import './sheet.css'

type Page = OfficialKind | DocumentKind
const KINDS: { id: Page; label: string; about: string }[] = [
  { id: 'player', label: 'Player sheet', about: 'Every character and ability, for your players' },
  { id: 'storyteller', label: 'Storyteller sheet', about: 'Jinxes, special rules and the night order at a glance' },
  { id: 'night', label: 'Night sheet', about: 'Who wakes when, for the Storyteller' },
  { id: 'almanac', label: DOCUMENT_NAMES.almanac, about: 'Your homebrew characters, explained' },
  { id: 'tokens', label: DOCUMENT_NAMES.tokens, about: 'Character and reminder tokens to cut out' }
]
const isOfficial = (kind: Page): kind is OfficialKind => kind === 'player' || kind === 'storyteller' || kind === 'night'
const STYLES: { id: PaperStyle; label: string }[] = [{ id: 'desert', label: 'Desert' }, { id: 'parchment', label: 'Parchment' }, { id: 'plain', label: 'Plain' }]
const SIZES: { id: PageSize; label: string }[] = [{ id: 'A4', label: 'A4' }, { id: 'Letter', label: 'Letter' }]
const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 3]
const FIT_LIMIT = 1.3
/** Matches `.page + .page` in doc-css.ts. */
const PAGE_GAP = 24
const REBUILD_DELAY = 180

/** Kept while other views are open. */
const remembered: { kind: Page; zoom: number | null } = { kind: 'player', zoom: null }

/** The markup each page on show was made from; the live page may differ once pictures are mended. */
const sources = new WeakMap<Element, string>()

/** Brings a loaded preview up to date in place, page by page, so it neither flashes nor jumps. */
const patch = (live: Document, html: string): void => {
  const next = new DOMParser().parseFromString(html, 'text/html')
  const css = (d: Document): Element => d.querySelector('style:not([data-fonts])')!
  if (css(live).textContent !== css(next).textContent) css(live).textContent = css(next).textContent
  live.title = next.title
  const old = [...live.body.children]
  const pages = [...next.body.children]
  pages.forEach((page, i) => {
    const source = page.outerHTML
    if (old[i] && (sources.get(old[i]) ?? old[i].outerHTML) === source) return
    sources.set(page, source)
    if (old[i]) old[i].replaceWith(page)
    else live.body.append(page)
  })
  old.slice(pages.length).forEach((page) => page.remove())
  mendPictures(live)
}

const Preview = ({ html, size, zoom, onFit }: { html: string; size: PageSize; zoom: number | null; onFit: (scale: number) => void }): ReactNode => {
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const loaded = useRef(false)
  const latest = useRef(html)
  const [first] = useState(html)
  const [fit, setFit] = useState(0)
  const width = (PAPER[size].w * 96) / 72
  const pageHeight = (PAPER[size].h * 96) / 72
  const pages = countPages(html)
  const height = pages * pageHeight + (pages - 1) * PAGE_GAP
  const scale = zoom ?? fit

  useLayoutEffect(() => {
    const el = stage.current!
    const measure = (): void => setFit(Math.min(FIT_LIMIT, Math.max(0.1, (el.clientWidth - (el.clientWidth < 600 ? 24 : 64)) / width)))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [width])
  useEffect(() => { if (fit) onFit(fit) }, [fit, onFit])

  // Zooming keeps the same part of the page in view.
  const before = useRef(scale)
  useLayoutEffect(() => {
    const el = stage.current!
    if (before.current && before.current !== scale) {
      const half = el.clientHeight / 2
      el.scrollTop = ((el.scrollTop + half) * scale) / before.current - half
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    }
    before.current = scale
  }, [scale])

  const refresh = useCallback(() => {
    const live = frame.current?.contentDocument
    if (loaded.current && live) patch(live, latest.current)
  }, [])
  useEffect(() => { latest.current = html; refresh() }, [html, refresh])

  return (
    <div ref={stage} className="sheet__stage" tabIndex={0} role="region" aria-label="Preview">
      <div className="sheet__paper" style={{ width: width * scale, height: height * scale }}>
        <iframe ref={frame} title="Document preview" sandbox="allow-same-origin" srcDoc={first} tabIndex={-1} scrolling="no" style={{ width, height, transform: `scale(${scale})` }}
          onLoad={() => { loaded.current = true; refresh() }} />
      </div>
    </div>
  )
}

const countPages = (html: string): number => html.split('<section class="page"').length - 1

export const SheetView = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const pageSize = useStore((s) => s.settings.pageSize)
  const setSettings = useStore((s) => s.setSettings)
  const setView = useStore((s) => s.setView)
  const openStudio = useStore((s) => s.openStudio)
  const toast = useStore((s) => s.toast)
  const [kind, setKind] = useState(remembered.kind)
  const style = useStore((s) => s.settings.paperStyle)
  const look = useStore((s) => s.settings.sheetLook)
  const [zoom, setZoom] = useState(remembered.zoom)
  const [fit, setFit] = useState(1)
  const [busy, setBusy] = useState<'print' | 'picture' | null>(null)
  useEffect(() => { Object.assign(remembered, { kind, zoom }) }, [kind, zoom])

  const empty = doc.characterIds.length === 0
  const noHomebrew = kind === 'almanac' && !doc.characterIds.some((id) => doc.customs[id])

  // Typing elsewhere can change the document many times a second; choices made here show at once.
  const [settled, setSettled] = useState(doc)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(doc), REBUILD_DELAY)
    return () => clearTimeout(timer)
  }, [doc])
  const official = isOfficial(kind) ? kind : null
  const [made, setMade] = useState<(Partial<OfficialPages> & { kind: OfficialKind; pageSize: PageSize; look: SheetLook; error?: string }) | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!official || !settled.characterIds.length) return
    const replaced = new AbortController()
    const show = (result: Partial<OfficialPages> & { error?: string }): void => { if (!replaced.signal.aborted) setMade({ ...result, kind: official, pageSize, look }) }
    officialPages(settled, official, pageSize, look, replaced.signal).then(show, (e: Error) => show({ error: e.message }))
    return () => replaced.abort()
  }, [settled, official, pageSize, look, attempt])
  const pagesMade = official && made?.kind === official && made.pageSize === pageSize && made.look === look ? made : null
  const html = useMemo(() => (official ? '' : buildDocument(settled, kind as DocumentKind, { pageSize, style })), [settled, official, kind, pageSize, style]) || (pagesMade?.html ?? '')
  const pages = countPages(html)

  const name = doc.meta.name.trim() || 'Untitled script'
  const fileName = kind === 'player' ? name : `${name} ${official ? `${kind} sheet` : kind}`
  const run = async (what: 'print' | 'picture', work: () => Promise<void>): Promise<void> => {
    setBusy(what)
    try { await work() } catch (e) { toast({ tone: 'error', message: e instanceof Error ? e.message : String(e) }) } finally { setBusy(null) }
  }
  const fresh = async (): Promise<string> => (official ? (await officialPages(doc, official, pageSize, look)).html : buildDocument(doc, kind as DocumentKind, { pageSize, style }))
  const print = (): Promise<void> => run('print', async () => {
    if (official) await downloadOfficialPdf(doc, pageSize, look)
    else await printDocument(await fresh(), fileName)
  })
  const save = (): Promise<void> => run('picture', async () => {
    const saved = await downloadPictures(await fresh(), pageSize, fileName)
    toast({ tone: 'success', message: saved === 1 ? 'Saved the page as a picture.' : `Saved ${saved} pages as pictures in a zip file.` })
  })

  const shown = zoom ?? fit
  const step = (direction: 1 | -1): void => {
    const next = direction > 0 ? ZOOMS.find((z) => z > shown + 0.01) : ZOOMS.findLast((z) => z < shown - 0.01)
    if (next) setZoom(next)
  }

  if (empty) {
    return <div className="sheet sheet--empty"><Empty title="Nothing to print yet"><p>Add some characters and this page shows your player, Storyteller and night sheets, almanac and tokens, ready for the printer.</p><Button variant="primary" onClick={() => setView('build')}>Add characters</Button></Empty></div>
  }
  return (
    <div className="sheet">
      <aside className="sheet__rail">
        <div className="sheet__kinds" role="group" aria-label="Document">
          {KINDS.map((k) => <button key={k.id} type="button" aria-pressed={k.id === kind} onClick={() => setKind(k.id)}><strong>{k.label}</strong><span>{k.about}</span></button>)}
        </div>
        <div className="sheet__options">
          {official && <div className="sheet__option"><span>Look</span><Segmented label="Look" options={LOOKS} value={look} onChange={(sheetLook) => setSettings({ sheetLook })} /></div>}
          {kind === 'almanac' && <div className="sheet__option"><span>Look</span><Segmented label="Look" options={STYLES} value={style} onChange={(paperStyle) => setSettings({ paperStyle })} /></div>}
          <div className="sheet__option"><span>Paper</span><Segmented label="Paper size" options={SIZES} value={pageSize} onChange={(size) => setSettings({ pageSize: size })} /></div>
        </div>
        <div className="sheet__actions">
          <Button variant="primary" disabled={!!busy || noHomebrew} onClick={() => void print()}>{official ? <Download size={16} /> : <Printer size={16} />}{busy === 'print' ? 'Preparing…' : official ? 'Save PDF' : 'Print or save as PDF'}</Button>
          <Button disabled={!!busy || noHomebrew} onClick={() => void save()}><ImageDown size={16} />{busy === 'picture' ? 'Drawing the pages…' : pages > 1 ? 'Save as pictures' : 'Save as picture'}</Button>
          {official && <p>The PDF has the player, Storyteller and night sheets.</p>}
          {kind === 'tokens' && <p>Print at 100% so the tokens come out at 45 and 25 mm.</p>}
        </div>
      </aside>
      <div className="sheet__main">
        {noHomebrew
          ? <Empty title="No homebrew on this script"><p>The almanac introduces characters your players haven't met before. Official characters aren't reprinted.</p><Button variant="primary" onClick={() => openStudio()}>Create a character</Button></Empty>
          : !html ? <Empty title={pagesMade?.error ? 'No PDF yet' : 'Laying out the pages…'}>{pagesMade?.error ? <><p>{pagesMade.error}</p><Button variant="primary" onClick={() => { setMade(null); setAttempt((n) => n + 1) }}>Try again</Button></> : <p>The first time takes a few seconds.</p>}</Empty>
          : <Preview key={official ? 'official' : 'own'} html={html} size={pageSize} zoom={zoom} onFit={setFit} />}
        {!noHomebrew && html && (
          <div className="sheet__status">
            <span>{pages === 1 ? '1 page' : `${pages} pages`}</span>
            <div role="group" aria-label="Zoom">
              <Button icon size="sm" variant="ghost" aria-label="Zoom out" disabled={shown <= ZOOMS[0]} onClick={() => step(-1)}><Minus size={15} /></Button>
              <span className="sheet__zoom">{Math.round(shown * 100)}%</span>
              <Button icon size="sm" variant="ghost" aria-label="Zoom in" disabled={shown >= ZOOMS[ZOOMS.length - 1]} onClick={() => step(1)}><Plus size={15} /></Button>
              <Button size="sm" variant="ghost" aria-pressed={zoom === null} onClick={() => setZoom(null)}>Fit width</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
