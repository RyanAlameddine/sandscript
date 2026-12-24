import Download from 'lucide-react/icons/download'
import ExternalLink from 'lucide-react/icons/external-link'
import { useMemo, type ReactNode } from 'react'
import { download } from '../lib/platform'
import { validate } from '../lib/validate'
import { useStore } from '../store'
import { Button, Dialog } from '../ui'
import { fileBase } from './export-files'
import './official-pdf.css'
import { SCRIPT_TOOL, hasPictures, scriptToolFile, scriptToolUrl } from './script-tool'

/** Sends the script to the official Script Tool, and says what to press there. */
export const OfficialPdf = ({ onClose }: { onClose: () => void }): ReactNode => {
  const doc = useStore((s) => s.doc)
  const toast = useStore((s) => s.toast)
  const setExportOpen = useStore((s) => s.setExportOpen)
  const url = useMemo(() => scriptToolUrl(doc), [doc])
  const errors = useMemo(() => validate(doc).filter((i) => i.severity === 'error'), [doc])

  if (errors.length) {
    return (
      <Dialog title="Official PDF" width={460} onClose={onClose} footer={<Button variant="primary" onClick={() => { onClose(); setExportOpen(true) }}>Show what to fix</Button>}>
        <p>The Script Tool can't read this script yet. {errors[0].message}</p>
      </Dialog>
    )
  }
  const save = async (): Promise<void> => {
    try { download(`${fileBase(doc)} for Script Tool.json`, await scriptToolFile(doc)) } catch (e) { toast({ tone: 'error', message: e instanceof Error ? e.message : String(e) }) }
  }
  return (
    <Dialog title="Official PDF" width={500} onClose={onClose}>
      <div className="official">
        <p>The official Script Tool makes this PDF itself, so it's the real format. {url ? 'It opens in a new tab with your script loaded.' : "This script is too big for a link, or has pictures you uploaded, so it goes across as a file."}</p>
        {!url && <Button variant="primary" onClick={() => void save()}><Download size={16} />Download the script file</Button>}
        <a className={`btn ${url ? 'btn--primary' : ''}`} href={url ?? SCRIPT_TOOL} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Open the Script Tool</a>
        <h3>In the Script Tool</h3>
        <ol>
          <li>On your first visit, close the <b>Welcome</b> tour. PDFs don't work until you do.</li>
          {!url && <li>Press the <b>upload arrow</b> at the top right, click the box that opens, and choose the file.</li>}
          {hasPictures(doc) && <li>Also once, open <b>settings</b> (the gear) and tick <b>Allow External Images</b>. Otherwise your homebrew icons are left out.</li>}
          <li>Press the <b>export</b> button (the page with an arrow), then <b>Export PDF</b>. It's greyed out for a few seconds while the tool loads.</li>
        </ol>
        <p className="official__note">Paper size and page choices are under Export Options & Preview.{url && ' The link contains your script, so the Script Tool’s server receives it.'}</p>
      </div>
    </Dialog>
  )
}
