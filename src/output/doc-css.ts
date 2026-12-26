/** Styles of the printed pages: the almanac and the token sheets. Sizes are in points. */
import { asset } from '../lib/platform'
import type { PageSize } from '@shared/types'
import { PAPER } from './doc-flow'
import { TOOL_PAPER } from './official-files'

const face = (name: string, path: string, weight = '400', style = 'normal'): string =>
  `@font-face{font-family:'${name}';src:url('${asset(path)}');font-weight:${weight};font-style:${style}}`
/** The printed game's own typefaces, which the build copies from the official Script Tool. Where one is missing, the bundled fonts stand in. */
export const toolFontCss = (): string => [
  face('Dumbledor', 'official/fonts/DumbledorKERNED02-Regular.ttf'), face('Trade Gothic', 'official/fonts/TradeGothicLTStd.ttf'), face('Trade Gothic', 'official/fonts/TradeGothicLTStd-Bd2.ttf', '700'),
  face('Goudy', 'official/fonts/OFLGoudyStM.otf'), face('Goudy', 'official/fonts/OFLGoudyStM-Italic.otf', '400', 'italic'), face('Unlovable', 'official/fonts/LHF-Unlovable.ttf')
].join('\n')
/** Kept in its own <style>, so the preview can swap everything else without reloading fonts. */
export const fontCss = (): string => [
  face('Jost', 'fonts/jost-latin-wght-normal.woff2', '100 900'), face('Instrument Sans', 'fonts/instrument-sans-latin-wght-normal.woff2', '400 700'), face('Forum', 'fonts/forum-latin-400-normal.woff2'), toolFontCss()
].join('\n')

export const documentCss = (size: PageSize): string => `
@page { size: ${PAPER[size].css}; margin: 0; }
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: transparent; }
body { width: ${PAPER[size].width}; -webkit-print-color-adjust: exact; print-color-adjust: exact; font: 400 9pt/1.25 'Instrument Sans', 'Segoe UI', sans-serif; color: #2a2119; -webkit-font-smoothing: antialiased; }
h1, h2, h3, p, ul { margin: 0; padding: 0; font-weight: 400; }
img, svg { display: block; }
i { font-style: normal; }
.page { position: relative; width: ${PAPER[size].width}; height: ${PAPER[size].height}; overflow: hidden; break-after: page; background: #fff; --ink: #2c241c; --soft: #6b5b49; --rule: #a8957a; --lace: #5a4034; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page:last-child { break-after: auto; }
@media screen { .page + .page { margin-top: 18pt; } }
[data-team='townsfolk'] { --team: #14639b; } [data-team='outsider'] { --team: #14639b; } [data-team='minion'] { --team: #8f1d1d; } [data-team='demon'] { --team: #8f1d1d; }
[data-team='traveller'] { --team: #67408c; } [data-team='fabled'] { --team: #8a6410; } [data-team='loric'] { --team: #40662b; }

/* Fancy and Dune are printed on parchment; Classic keeps the layout and saves the ink. */
.page[data-look]:not([data-look='classic']) { background: var(--paper) url('${asset(`official/${TOOL_PAPER}`)}') center / cover; background-blend-mode: multiply; box-shadow: inset 0 0 70pt #5a403440; }
.lace { position: absolute; left: 0; top: 9pt; width: 100%; height: 36pt; color: var(--lace); opacity: .82; }
.lace--foot { top: auto; bottom: 9pt; transform: scaleY(-1); }
[data-look='classic'] .lace { height: 0; top: 34pt; left: 30pt; width: calc(100% - 60pt); border-top: .75pt solid var(--ink); opacity: 1; }
[data-look='classic'] .lace--foot { top: auto; bottom: 34pt; }
/* The edition's drawing runs off the outer edge and fades out towards the text and the footer. */
.corner { position: absolute; bottom: 59pt; -webkit-mask-image: linear-gradient(to top, transparent, #000 24%), linear-gradient(to var(--fade), #000 68%, transparent); -webkit-mask-composite: source-in; mask-composite: intersect; }
[data-side='left'] .corner { left: 0; --fade: right; } [data-side='right'] .corner { right: 0; --fade: left; }
.corner svg { width: auto; height: 31mm; }

.mast { position: absolute; top: 48pt; left: var(--outer); right: var(--outer); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.mast h1 { max-width: 100%; padding: 0 4pt 3pt; font: 400 31pt/36pt 'Unlovable', 'Dumbledor', 'Forum', serif; white-space: nowrap; color: var(--title, var(--ink)); }
.mast p { font: italic 400 10pt/13pt 'Goudy', Georgia, serif; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.edge { position: absolute; top: calc(var(--head) + 6pt); width: var(--outer); display: flex; flex-direction: column; align-items: center; font-family: 'Dumbledor', 'Forum', serif; line-height: 1.24; color: var(--team); }
[data-side='right'] .edge { right: 0; }
.body { position: absolute; top: var(--head); bottom: var(--foot); left: var(--outer); right: var(--inner); display: flex; gap: var(--gutter); }
[data-side='right'] .body { left: var(--inner); right: var(--outer); }
.col { position: relative; flex: none; height: 100%; }
.col + .col::before { content: ''; position: absolute; left: calc(var(--gutter) / -2); top: 4pt; bottom: 0; border-left: .5pt solid var(--rule); }
.col > * + * { margin-top: 26pt; }
.foot { z-index: 1; position: absolute; left: var(--outer); right: var(--inner); bottom: 45pt; height: 15pt; display: flex; align-items: center; gap: 9pt; border-bottom: .4pt solid var(--rule); font: 400 6.5pt/1 'Goudy', Georgia, serif; letter-spacing: .28em; text-transform: uppercase; color: var(--soft); }
[data-side='left'] .foot { left: calc(var(--outer) - 22pt); }
[data-side='right'] .foot { left: var(--inner); right: calc(var(--outer) - 22pt); flex-direction: row-reverse; }
.foot b { flex: none; width: 12pt; height: 12pt; margin: 0 3pt 3pt; display: grid; place-items: center; transform: rotate(45deg); border: .6pt solid var(--soft); font: 400 8pt/1 'Dumbledor', 'Forum', serif; letter-spacing: 0; color: var(--team, var(--ink)); }
.foot b i { transform: rotate(-45deg); }
.foot span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.art { position: relative; display: block; flex: none; overflow: hidden; }
.art img { position: absolute; object-fit: contain; }
.copy { font: 400 9.2pt/12.2pt 'Goudy', Georgia, serif; font-variant-numeric: lining-nums; white-space: pre-line; overflow-wrap: anywhere; }
.info { font-size: .8em; font-weight: 700; letter-spacing: .03em; text-transform: uppercase; }
.mark { display: inline-block; width: .9em; height: .9em; vertical-align: -.12em; margin: 0 .1em; }
.pair { display: flex; align-items: flex-start; gap: 6pt; }
.pair p { flex: 1; min-width: 0; }

.entry { position: relative; }
.entry + .entry::before { content: ''; position: absolute; top: -13pt; left: 30%; right: 30%; border-top: .5pt solid var(--rule); }
.entry > * + * { margin-top: 5pt; }
.entry__head { display: flex; flex-direction: column; align-items: center; text-align: center; }
.entry h2, .entry__ability, .entry__flavor { text-wrap: balance; }
.entry h2 { margin-top: 3pt; font: 400 16.5pt/18pt 'Dumbledor', 'Forum', serif; color: var(--team); overflow-wrap: anywhere; }
.entry__ability { width: 88%; margin-top: 2pt; font: 400 8.5pt/11pt 'Trade Gothic', 'Instrument Sans', sans-serif; color: var(--team); overflow-wrap: anywhere; }
.entry__ability b { font-weight: 700; }
.flourish { width: 100%; height: 14pt; display: flex; align-items: center; gap: 5pt; color: var(--team); }
.flourish i { flex: 1; border-top: .6pt solid currentColor; }
.flourish svg { width: 17pt; height: 10pt; }
.entry__flavor { width: 86%; font: italic 400 9pt/11.8pt 'Goudy', Georgia, serif; color: var(--soft); overflow-wrap: anywhere; }
.entry h3 { height: 16pt; font: 400 11pt/15pt 'Dumbledor', 'Forum', serif; text-align: center; color: var(--team); }
.chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 5pt; padding-top: 2pt; }
.chips > span { position: relative; }

.sheet-note { position: absolute; left: var(--pad); right: var(--pad); top: var(--note); font-size: 7pt; line-height: 9pt; color: #66605a; }
.cut { position: absolute; border-radius: 50%; }
.cut::after { content: ''; position: absolute; inset: -.15mm; border: .3pt solid #8b857d; border-radius: 50%; }
.reminder { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; }
.reminder > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.reminder > img { position: absolute; object-fit: contain; }
.reminder > .reminder__face { inset: 0; width: 100%; height: 100%; }
`
