/** Printable documents. The in-app preview, print/PDF and PNG export all use these same HTML strings. */
import type { PageSize, ScriptDoc, Team } from '@shared/types'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { genericArt, rasterize } from '../lib/art'
import { measureArt } from '../lib/artBounds'
import { scriptCharacters } from '../lib/doc'
import { AlmanacPages } from './doc-almanac'
import { documentCss, fontCss } from './doc-css'
import { ART_SCALE } from './doc-parts'
import { TokenPages } from './doc-tokens'
import type { SheetLook } from './official'

/** What the official Script Tool doesn't print. The player sheet and night sheet are the tool's own (official.ts). */
export type DocumentKind = 'almanac' | 'tokens'
export interface DocumentOptions { pageSize: PageSize; /** The script's look, as on its sheets. */ look?: SheetLook }

export const DOCUMENT_NAMES: Record<DocumentKind, string> = { almanac: 'Almanac', tokens: 'Tokens' }

/** A complete, self-contained HTML document (absolute asset URLs, inline CSS, @page size, no scripts). */
export const buildDocument = (doc: ScriptDoc, kind: DocumentKind, options: DocumentOptions): string => {
  const size = options.pageSize
  const look = options.look ?? 'classic'
  const pages: Record<DocumentKind, () => ReactNode> = {
    almanac: () => <AlmanacPages doc={doc} size={size} look={look} />,
    tokens: () => <TokenPages doc={doc} size={size} look={look} />
  }
  const name = doc.meta.name.trim() || 'Untitled script'
  // Only our own CSS goes in unescaped; everything the user typed is escaped by React.
  return '<!doctype html>' + renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>{`${name}: ${DOCUMENT_NAMES[kind].toLowerCase()}`}</title>
        <style data-fonts="" dangerouslySetInnerHTML={{ __html: fontCss() }} />
        <style dangerouslySetInnerHTML={{ __html: documentCss(size) }} />
      </head>
      <body>{pages[kind]()}</body>
    </html>
  )
}

/** The document, once homebrew pictures have been measured for their tokens. */
export const buildMeasured = async (doc: ScriptDoc, kind: DocumentKind, options: DocumentOptions): Promise<string> => {
  await measureArt(scriptCharacters(doc))
  return buildDocument(doc, kind, options)
}

/** Swaps a picture that can't be used for its team's generic icon. */
const useGenericArt = (img: HTMLImageElement, source?: string): void => {
  const team = img.closest('[data-team]')?.getAttribute('data-team') as Team | null | undefined
  if (!team) { img.remove(); return }
  img.src = source ?? genericArt(team)
  if (img.parentElement?.classList.contains('art')) {
    const offset = `${(1 - ART_SCALE.padded) * 50}%`
    Object.assign(img.style, { width: `${ART_SCALE.padded * 100}%`, height: `${ART_SCALE.padded * 100}%`, left: offset, top: offset })
  }
}
const teamOf = (img: Element): Team | null => (img.closest('[data-team]')?.getAttribute('data-team') as Team | null) ?? null

/** Replaces pictures that fail to load. Call on a document from buildDocument, which runs no scripts of its own. */
export const mendPictures = (page: Document): void => {
  for (const img of page.images) {
    const mend = (): void => { if (!img.dataset.mended) { img.dataset.mended = 'true'; useGenericArt(img) } }
    if (img.complete && !img.naturalWidth) mend()
    else if (!img.complete) img.addEventListener('error', mend, { once: true })
  }
}

/** Some PDF viewers draw a masked or filtered SVG as a solid square, so such pictures go to print as bitmaps. */
export const flattenPictures = async (page: Document): Promise<void> => {
  const drawn = new Map<string, Promise<string | null>>()
  await Promise.all([...page.images].filter((img) => /^data:image\/svg|\.svg(\?|$)/i.test(img.src)).map(async (img) => {
    if (!drawn.has(img.src)) drawn.set(img.src, fetch(img.src).then((r) => r.text()).then((svg) => (/<(mask|filter)[\s>]/.test(svg) ? rasterize(img.src) : null)).catch(() => null))
    const png = await drawn.get(img.src)
    if (png) img.src = png
  }))
}

const within = <T,>(promise: Promise<T>, ms: number): Promise<T | undefined> => Promise.race([promise, new Promise<undefined>((r) => setTimeout(r, ms))])

/** Loads a document in an invisible frame that can't run scripts. */
const openHidden = async (html: string): Promise<HTMLIFrameElement> => {
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:900px;height:1200px;border:0;visibility:hidden'
  const loaded = new Promise<void>((r) => { frame.onload = () => r() })
  frame.srcdoc = html
  document.body.append(frame)
  await within(loaded, 15_000)
  const page = frame.contentDocument!
  mendPictures(page)
  await within(flattenPictures(page), 10_000)
  await within(Promise.all([page.fonts.ready, ...[...page.images].map((img) => img.decode().catch(() => undefined))]), 10_000)
  return frame
}

/** Opens the browser's print dialog (Save as PDF) for a document, with `title` as the suggested file name. */
export const printDocument = async (html: string, title: string): Promise<void> => {
  const frame = await openHidden(html)
  const win = frame.contentWindow!
  // Browsers take the file name from the frame or from the page around it.
  const previous = document.title
  let done = false
  const finish = (): void => {
    if (done) return
    done = true
    if (document.title === title) document.title = previous
    setTimeout(() => frame.remove(), 1000)
  }
  frame.contentDocument!.title = title
  document.title = title
  win.addEventListener('afterprint', finish, { once: true })
  // Some browsers never fire afterprint in a frame.
  setTimeout(finish, 120_000)
  try {
    win.focus()
    win.print()
  } catch {
    finish()
    throw new Error('This browser blocked printing. Try again, or save the pages as pictures instead.')
  }
}

/** A drawn page drops any style that holds more than a megabyte or two, so a big paper texture travels as a JPEG. */
const lighter = async (blob: Blob): Promise<Blob> => {
  const bitmap = blob.size < 1_000_000 ? null : await createImageBitmap(blob).catch(() => null)
  if (!bitmap) return blob
  const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  return new Promise((done) => canvas.toBlob((jpeg) => done(jpeg ?? blob), 'image/jpeg', 0.85))
}

const toDataUrl = async (url: string, paper = false): Promise<string> => {
  if (url.startsWith('data:')) return url
  const response = await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`${response.status}`)
  const blob = paper ? await lighter(await response.blob()) : await response.blob()
  return new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Renders each printed page of a document to a PNG blob at `scale`x. */
export const documentToPngs = async (html: string, _pageSize: PageSize, scale = 2): Promise<Blob[]> => {
  const frame = await openHidden(html)
  try {
    const page = frame.contentDocument!
    // An SVG drawn to a canvas can't load anything, so every picture and font travels inside it.
    const cache = new Map<string, Promise<string>>()
    const inline = (url: string, paper = false): Promise<string> => {
      if (!cache.has(url)) cache.set(url, toDataUrl(url, paper))
      return cache.get(url)!
    }
    await Promise.all([...page.images].map(async (img) => {
      const team = teamOf(img)
      for (const name of ['loading', 'decoding', 'srcset']) img.removeAttribute(name)
      try { img.src = await inline(img.src) } catch {
        // A picture on a site that doesn't share it would lock the canvas.
        const generic = team && await inline(genericArt(team)).catch(() => null)
        if (generic) useGenericArt(img, generic)
        else img.remove()
      }
    }))
    let css = [...page.querySelectorAll('style')].map((s) => s.textContent).join('\n').replace(/@media screen \{[^}]*\{[^}]*\}\s*\}/, '')
    for (const [, url] of [...css.matchAll(/url\('([^']+)'\)/g)]) css = css.replaceAll(url, await inline(url, true))

    const blobs: Blob[] = []
    for (const section of page.querySelectorAll<HTMLElement>('.page')) {
      const { width, height } = section.getBoundingClientRect()
      const clone = section.cloneNode(true) as HTMLElement
      clone.style.margin = '0'
      const holder = page.createElement('div')
      holder.className = 'root'
      const style = page.createElement('style')
      style.textContent = css.replace(/(^|[\s,])body \{/g, '$1.root {')
      holder.append(style, clone)
      const markup = new XMLSerializer().serializeToString(holder)
      const [w, h] = [Math.round(width * scale), Math.round(height * scale)]
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width + 1}" height="${height + 1}">${markup}</foreignObject></svg>`
      const picture = new Image()
      picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
      await picture.decode()
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')!.drawImage(picture, 0, 0, w, h)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
      if (!blob) throw new Error('empty')
      blobs.push(blob)
    }
    return blobs
  } catch {
    throw new Error("This browser can't save the pages as pictures. Use Print and choose Save as PDF, or open Sandscript in Edge or Chrome.")
  } finally {
    frame.remove()
  }
}
