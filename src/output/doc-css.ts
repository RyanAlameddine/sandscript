/** Styles of the printed pages. Sizes are in points, and set per page through --b (body size) and friends. */
import { asset } from '../lib/platform'
import type { PageSize } from '@shared/types'
import { PAPER } from './doc-flow'

export type PaperStyle = 'desert' | 'parchment' | 'plain'

/** Kept in its own <style>, so the preview can swap everything else without reloading fonts. */
export const fontCss = (): string => [
  ['Jost', 'jost-latin-wght-normal', '100 900'], ['Instrument Sans', 'instrument-sans-latin-wght-normal', '400 700'], ['Forum', 'forum-latin-400-normal', '400']
].map(([name, file, weight]) => `@font-face{font-family:'${name}';src:url('${asset(`fonts/${file}.woff2`)}') format('woff2');font-weight:${weight}}`).join('\n')

export const documentCss = (size: PageSize): string => `
@page { size: ${PAPER[size].css}; margin: 0; }
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: transparent; }
body { width: ${PAPER[size].width}; -webkit-print-color-adjust: exact; print-color-adjust: exact; font: 400 9pt/1.25 'Instrument Sans', 'Segoe UI', sans-serif; color: #2a2119; -webkit-font-smoothing: antialiased; }
h1, h2, h3, p, ul { margin: 0; padding: 0; font-weight: 400; }
img, svg { display: block; }
.page { position: relative; width: ${PAPER[size].width}; height: ${PAPER[size].height}; overflow: hidden; break-after: page; background: var(--paper); --paper: #fff; --ink: #2a2119; --soft: #665847; --rule: #dac7a3; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page:last-child { break-after: auto; }
.page[data-paper='desert'] { --paper: #faf4e6; }
.page[data-paper='parchment'] { --paper: #f3e8ce; --rule: #b99c69; --soft: #63523a; }
.page[data-paper='plain'] { --ink: #1c1a18; --soft: #55504a; --rule: #bdb8b0; }
@media screen { .page + .page { margin-top: 18pt; } }
[data-team='townsfolk'] { --team: #1c5a96; } [data-team='outsider'] { --team: #1b6680; } [data-team='minion'] { --team: #9c2f22; } [data-team='demon'] { --team: #7a1212; }
[data-team='traveller'] { --team: #67408c; } [data-team='fabled'] { --team: #7d5a0c; } [data-team='loric'] { --team: #40662b; }

.horizon, .foreground { position: absolute; left: 0; width: 100%; }
.horizon { top: 0; height: var(--mast); }
.horizon--slim { height: calc(var(--mast) - 12pt); }
.foreground { bottom: 0; }
.mast { position: absolute; inset: 0 var(--pad) auto; height: var(--mast); display: flex; align-items: center; gap: 12pt; }
.mast__text { min-width: 0; flex: 1; }
.mast h1 { font: 400 28pt/1.08 'Forum', Georgia, serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-bottom: .06em; }
.mast p { font-size: 9pt; line-height: 13pt; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mast__logo { max-height: calc(var(--mast) * .72); max-width: 190pt; object-fit: contain; }
[data-paper='desert'] .mast { padding-bottom: calc(var(--mast) * .4); padding-right: 24%; }
[data-paper='desert'] .mast p { color: #4b3a26; }
[data-paper='desert'] .mast--slim { padding-bottom: 24pt; }
[data-paper='parchment'] .mast { justify-content: center; text-align: center; top: 7pt; }
[data-paper='parchment'] .foot { bottom: 23pt; }
[data-paper='parchment'] .mast__text { flex: 0 1 auto; }
[data-paper='plain'] .mast { align-items: flex-end; padding-bottom: 7pt; border-bottom: .75pt solid var(--ink); height: calc(var(--mast) - 8pt); }
.mast--slim h1 { font-size: 14pt; }
.frame { position: absolute; inset: 14pt; border: .75pt solid var(--rule); }
.frame::after { content: ''; position: absolute; inset: 2.5pt; border: .35pt solid var(--rule); }

.body { position: absolute; left: var(--pad); right: var(--pad); top: calc(var(--mast) + 4pt); display: flow-root; }
.body > * + * { margin-top: var(--between); }
.foot { position: absolute; left: var(--pad); right: var(--pad); bottom: 17pt; height: 10pt; display: flex; justify-content: space-between; font-size: 7pt; line-height: 10pt; color: var(--soft); }
.foot[data-on-sand='true'] { color: var(--ink); }

.head { height: var(--head); display: flex; align-items: center; gap: 7pt; color: var(--team, var(--ink)); }
.head h2 { flex: none; font: 400 calc(var(--b) * 1.6)/1 'Forum', Georgia, serif; }
.head small { font: 400 calc(var(--b) * .92)/1 'Instrument Sans', sans-serif; color: var(--soft); }
.head::after { content: ''; flex: 1; height: .5pt; background: var(--team, var(--rule)); opacity: .45; }
.cols { display: grid; grid-auto-flow: column; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: var(--colgap); align-items: start; }
.cols[data-cols='1'] { grid-template-columns: minmax(0, 1fr); }

.art { position: relative; display: block; flex: none; overflow: hidden; }
.art img { position: absolute; object-fit: contain; }
.char { display: flex; align-items: flex-start; gap: var(--artgap); }
.char > div { flex: 1; min-width: 0; }
.char h3 { font: 600 calc(var(--b) * 1.12)/calc(var(--b) * 1.36) 'Jost', sans-serif; color: var(--team); overflow-wrap: anywhere; }
.char h3 .art { display: inline-block; vertical-align: middle; margin: calc(var(--b) * -.2) 0 calc(var(--b) * -.1) 2pt; }
.char h3 .art:first-of-type { margin-left: 5pt; }
.copy { font-size: var(--b); line-height: calc(var(--b) * 1.22); white-space: pre-line; overflow-wrap: anywhere; text-wrap: pretty; }
.copy b { font-weight: 650; }
.pair { display: flex; align-items: flex-start; gap: var(--artgap); }
.pair > span { display: flex; flex: none; }
.pair p { flex: 1; min-width: 0; }

.setup { table-layout: fixed; border-collapse: collapse; width: 100%; font-size: calc(var(--b) * .94); line-height: calc(var(--b) * 1.4); font-variant-numeric: tabular-nums; }
.setup th, .setup td { padding: 0; height: calc(var(--b) * 1.5); text-align: center; font-weight: 400; }
.setup th:first-child { text-align: left; font-weight: 600; width: 19%; color: var(--team, var(--ink)); }
.setup thead th { font-weight: 600; border-bottom: .5pt solid var(--rule); }
.setup td { color: var(--team); }

.step { display: grid; grid-template-columns: calc(var(--b) * 1.7) var(--art) var(--name) minmax(0, 1fr); column-gap: 7pt; align-items: center; border-top: .75pt solid var(--rule); padding: var(--row) 0; min-height: calc(var(--art) + var(--row) * 2); }
.step:first-child { border-top: 0; }
.step h3 { font: 600 calc(var(--b) * 1.12)/calc(var(--b) * 1.3) 'Jost', sans-serif; color: var(--team, var(--ink)); overflow-wrap: anywhere; }
.step__n { font-size: calc(var(--b) * .85); color: var(--soft); text-align: right; font-variant-numeric: tabular-nums; }
.step--special h3 { font-weight: 500; }
.step--special .copy { color: var(--soft); }
.step__sign { justify-self: center; color: var(--soft); }
.info { font: 600 .98em/1 'Jost', sans-serif; }
.mark { display: inline-block; width: .86em; height: .86em; vertical-align: -.1em; margin: 0 .1em; }

.entry { position: relative; padding-left: calc(var(--side) + 16pt); }
.entry__side { position: absolute; left: 0; top: 0; width: var(--side); }
.entry h2 { font: 400 24pt/27pt 'Forum', Georgia, serif; color: var(--team); overflow-wrap: anywhere; }
.entry__team { font-size: 9pt; line-height: 14pt; color: var(--soft); }
.entry__ability { font-size: 11pt; line-height: 14.5pt; font-weight: 500; margin-top: 4pt; white-space: pre-line; overflow-wrap: anywhere; }
.entry__flavor { font: 400 11.5pt/15pt 'Forum', Georgia, serif; color: var(--soft); margin-top: 6pt; white-space: pre-line; overflow-wrap: anywhere; }
.part h4 { margin: 0; font: 600 10pt/14pt 'Jost', sans-serif; color: var(--ink); }
.part--rule { border-top: .5pt solid var(--rule); height: .5pt; }
.chips { display: flex; flex-wrap: wrap; gap: 6pt; margin-top: 3pt; }

.sheet-note { position: absolute; left: var(--pad); right: var(--pad); top: var(--note); font-size: 7pt; line-height: 9pt; color: #66605a; }
.cut { position: absolute; border-radius: 50%; }
.cut::after { content: ''; position: absolute; inset: -.15mm; border: .3pt solid #8b857d; border-radius: 50%; }
.reminder { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; background: #f6ecd8; color: #2b2118; }
.chips .reminder { border: .5pt solid #bda67c; }
.reminder .art { position: absolute; left: 25%; top: 7%; }
.reminder p { position: absolute; left: 9%; right: 9%; top: 57%; height: 33%; display: flex; align-items: center; justify-content: center; text-align: center; font-family: 'Jost', sans-serif; font-weight: 500; line-height: 1.08; overflow-wrap: anywhere; text-wrap: balance; }
`
