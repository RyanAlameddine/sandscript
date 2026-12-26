import { useMemo, useState, type ReactNode } from 'react'
import { copyText, download } from '../lib/platform'
import { httpUrl, iconFileName } from '../lib/scriptJson'
import { validate } from '../lib/validate'
import { useStore } from '../store'
import { Button, Dialog, Field, Segmented } from '../ui'
import { buildDocument, printDocument, type DocumentKind } from './documents'
import { downloadIconPack, downloadOfficialPdf, downloadSheetPng, fileBase, localIcons, scriptJsonText, type IconChoice } from './export-files'
import './export.css'
import { createShareLink } from './share'
import { LOOKS } from './looks'

const PRINTS: { kind: DocumentKind; label: string; title: string }[] = [
  { kind: 'almanac', label: 'Almanac', title: ' almanac' }, { kind: 'tokens', label: 'Tokens', title: ' tokens' }
]

const Part = ({ title, about, children }: { title: string; about: ReactNode; children: ReactNode }): ReactNode => (
  <section className="export-part"><div className="export-part__text"><h3>{title}</h3><p>{about}</p></div>{children}</section>
)

export const ExportDialog = (): ReactNode => {
  const doc = useStore((s) => s.doc)
  const pageSize = useStore((s) => s.settings.pageSize)
  const style = useStore((s) => s.settings.paperStyle)
  const look = useStore((s) => s.settings.sheetLook)
  const { setExportOpen, setMeta, setSettings, openStudio, saveProject, toast } = useStore.getState()
  const [busy, setBusy] = useState<string | null>(null)
  const [icons, setIcons] = useState<IconChoice>(() => (doc.meta.imageBaseUrl ? 'host' : 'none'))
  /** Shown for copying by hand when the browser refuses. */
  const [manualLink, setManualLink] = useState(false)

  const errors = useMemo(() => validate(doc).filter((i) => i.severity === 'error'), [doc])
  const local = useMemo(() => localIcons(doc), [doc])
  const link = useMemo(() => createShareLink(doc), [doc])
  const hasHomebrew = doc.characterIds.some((id) => doc.customs[id])
  const empty = !doc.characterIds.length
  const name = fileBase(doc)
  const folder = doc.meta.imageBaseUrl ?? ''
  const goodFolder = httpUrl(folder)?.replace(/\/+$/, '')

  const run = async (key: string, work: () => Promise<void>, problem: string): Promise<void> => {
    if (busy) return
    setBusy(key)
    try { await work() } catch (e) { toast({ tone: 'error', message: `${problem} ${e instanceof Error ? e.message : ''}`.trim() }) } finally { setBusy(null) }
  }
  const label = (key: string, text: string): string => (busy === key ? 'Working…' : text)
  const copy = async (text: string, message: string): Promise<void> => { await copyText(text); toast({ tone: 'success', message }) }

  if (empty) {
    return (
      <Dialog title="Export" width={440} onClose={() => setExportOpen(false)} footer={<Button variant="primary" onClick={() => setExportOpen(false)}>Back to the script</Button>}>
        <p className="export-empty">There's nothing to export yet. Add some characters first.</p>
      </Dialog>
    )
  }

  return (
    <Dialog title="Export" width={640} onClose={() => setExportOpen(false)}>
      <div className="export">
        <section className="export-main">
          <div className="export-part__text"><h3>Script JSON</h3><p>For the official Clocktower app and most other tools.</p></div>
          {errors.length > 0 && (
            <div className="export-errors">
              <p>{errors.length === 1 ? 'Fix this first:' : `Fix these ${errors.length} things first:`}</p>
              <ul>
                {errors.map((e) => (
                  <li key={e.id}><span>{e.message}</span>
                    {e.characterId && <Button size="sm" aria-label={`Edit ${doc.customs[e.characterId]?.name || 'unnamed character'}`} onClick={() => { setExportOpen(false); openStudio({ id: e.characterId }) }}>Edit</Button>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!errors.length && local.length > 0 && (
            <fieldset className="export-icons">
              <legend>{local.length === 1 ? '1 homebrew icon exists' : `${local.length} homebrew icons exist`} only in this browser. The official app loads icons from web addresses.</legend>
              <label><input type="radio" name="export-icons" checked={icons === 'none'} onChange={() => setIcons('none')} /><span>Leave them out<small>Works everywhere, without those icons.</small></span></label>
              <label><input type="radio" name="export-icons" checked={icons === 'host'} onChange={() => setIcons('host')} /><span>Host them myself<small>Upload the icon files to a public folder, such as GitHub Pages.</small></span></label>
              {icons === 'host' && (
                <div className="export-host">
                  <Button disabled={!!busy} onClick={() => void run('pack', () => downloadIconPack(doc), "Couldn't make the icon pack.")}>{label('pack', 'Download icon pack')}</Button>
                  <Field label="Public folder address" type="url" value={folder} placeholder="https://example.com/icons" onChange={(v) => setMeta({ imageBaseUrl: v || undefined })}
                    error={folder && !goodFolder ? 'Start with https:// and use the full address of the folder.' : undefined}
                    hint={goodFolder ? <>The JSON will point to <span className="export-url">{goodFolder}/{iconFileName(local[0].id)}</span></> : 'Until you add it, the JSON leaves these icons out.'} />
                </div>
              )}
              <label><input type="radio" name="export-icons" checked={icons === 'embed'} onChange={() => setIcons('embed')} /><span>Put them inside the JSON<small>A larger file that only some tools can show.</small></span></label>
            </fieldset>
          )}
          <div className="export-actions">
            <Button variant="primary" disabled={!!errors.length || !!busy} onClick={() => void run('json', async () => download(`${name}.json`, await scriptJsonText(doc, icons)), "Couldn't export the script.")}>{label('json', 'Download JSON')}</Button>
            <Button disabled={!!errors.length || !!busy} onClick={() => void run('copy', async () => copy(await scriptJsonText(doc, icons), 'Script JSON copied.'), "Couldn't copy. Use Download JSON instead.")}>{label('copy', 'Copy JSON')}</Button>
          </div>
        </section>

        <Part title="Print or PDF" about="The script PDF has the player, Storyteller and night sheets. Classic looks like the official Script Tool's; Fancy and Dune look like the sheets in the box. For the rest, choose “Save as PDF” in the print dialog.">
          <Segmented label="Paper size" options={[{ id: 'A4', label: 'A4' }, { id: 'Letter', label: 'Letter' }]} value={pageSize} onChange={(v) => setSettings({ pageSize: v })} />
          <div className="export__look"><Segmented label="Script look" options={LOOKS} value={look} onChange={(sheetLook) => setSettings({ sheetLook })} /></div>
          <div className="export-actions export-actions--print">
            <Button disabled={!!busy} onClick={() => void run('pdf', () => downloadOfficialPdf(doc, pageSize, look), "Couldn't save the PDF.")}>{label('pdf', 'Script PDF')}</Button>
            {PRINTS.filter((p) => p.kind !== 'almanac' || hasHomebrew).map((p) => (
              <Button key={p.kind} disabled={!!busy} onClick={() => void run(p.kind, () => printDocument(buildDocument(doc, p.kind, { pageSize, style }), name + p.title), "Couldn't open the print dialog.")}>{label(p.kind, p.label)}</Button>
            ))}
          </div>
        </Part>
        <Part title="Picture" about="Every script sheet as a PNG, for chats and posts.">
          <Button disabled={!!busy} onClick={() => void run('png', () => downloadSheetPng(doc, pageSize, look), "Couldn't make the picture.")}>{label('png', 'Download PNGs')}</Button>
        </Part>
        <Part title="Share link" about={<>Opens a copy in Sandscript. Nothing is uploaded.{link.warnings.map((w) => <span key={w} className="export-warning">{w}</span>)}</>}>
          <Button disabled={!!busy} onClick={() => void run('link', async () => {
            try { await copy(link.url, 'Share link copied.') } catch { setManualLink(true) }
          }, "Couldn't copy the link.")}>Copy link</Button>
          {manualLink && <div className="export-manual"><Field label="This browser blocked copying. Copy the link from here:" value={link.url} onChange={() => undefined} /></div>}
        </Part>
        <Part title="Project file" about="Everything, with pictures and private notes, to keep or edit later.">
          <Button disabled={!!busy} onClick={() => void run('project', async () => { await saveProject(true) }, "Couldn't save the project.")}>Save project</Button>
        </Part>
      </div>
    </Dialog>
  )
}
