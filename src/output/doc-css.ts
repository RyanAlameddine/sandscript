/** Styles of the printed pages. Sizes are in points, and set per page through --b (body size) and friends. */
import { asset } from '../lib/platform'
import type { PageSize } from '@shared/types'
import { PAPER } from './doc-flow'

/** standard: the official script tool's own layout, for the player sheet only. */
export type PaperStyle = 'standard' | 'desert' | 'parchment' | 'plain'

/** Kept in its own <style>, so the preview can swap everything else without reloading fonts. */
export const fontCss = (): string => [
  ['Jost', 'jost-latin-wght-normal', '100 900'], ['Instrument Sans', 'instrument-sans-latin-wght-normal', '400 700'], ['Forum', 'forum-latin-400-normal', '400'],
  ['Archivo', 'archivo-latin-standard-normal', '100 900;font-stretch:62% 125%'], ['Metamorphous', 'metamorphous-latin-400-normal', '400'], ['IM Fell English SC', 'im-fell-english-sc-latin-400-normal', '400']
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

.page[data-paper='standard'] { --maroon: #5c1f22; --line: #cbbcb6; color: #1f1c1b; font: 300 8.5pt/1.22 'Archivo', 'Arial Narrow', Arial, sans-serif; font-stretch: 88%; font-kerning: none; }
[data-paper='standard'] h1, [data-paper='standard'] h2, .s-recommended h3 { font-family: 'Metamorphous', Georgia, serif; font-stretch: 100%; font-weight: 400; color: var(--maroon); text-transform: uppercase; white-space: nowrap; }
.s-mast { position: absolute; left: 16pt; right: 16pt; top: 8pt; height: 27pt; display: flex; align-items: center; gap: 7pt; color: var(--maroon); }
.s-mast h1 { min-width: 0; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; }
.s-by { flex: none; max-width: 120pt; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.s-special { flex: none; margin: -9pt 0 0 auto; display: flex; gap: 8pt; font-size: 8pt; }
.s-special > span { display: flex; align-items: center; gap: 2pt; white-space: nowrap; }
.s-mast > p { position: absolute; left: 0; bottom: -.5pt; font-size: 5.5pt; line-height: 6pt; font-weight: 700; color: #1f1c1b; white-space: nowrap; }
.s-body { position: absolute; left: 0; right: 0; display: flow-root; }
.s-head { position: relative; margin: 0 16pt; }
.s-head::before { content: ''; position: absolute; left: 0; right: 0; top: 0; border-top: .6pt solid var(--line); }
.s-head h2 { position: absolute; right: 21pt; top: -7.3pt; width: 74pt; height: 14.6pt; border: 1.8pt double var(--line); border-radius: 7.3pt; background: #fff; text-align: center; font-size: 6.6pt; line-height: 11pt; }
.s-row { position: relative; display: flex; align-items: center; padding: 0 16pt 0 118pt; font-size: var(--b); }
.s-row > .art { position: absolute; left: 31.5pt; top: 50%; transform: translate(-50%, -50%); }
.s-name { position: absolute; left: 53pt; width: 62pt; top: 50%; transform: translateY(-50%); }
.s-name h3 { font-weight: 700; overflow-wrap: anywhere; }
.s-partners { position: absolute; left: 0; top: 100%; width: 66pt; display: flex; flex-wrap: wrap; margin-top: -1pt; }
.s-row > p { flex: 1; min-width: 0; white-space: pre-line; overflow-wrap: anywhere; }
.s-foot { position: absolute; left: 16pt; right: 21pt; bottom: 6pt; display: flex; justify-content: space-between; font-size: 7.6pt; line-height: 10pt; color: #8b8583; }
.s-foot b { font-weight: 300; color: var(--maroon); }
.s-foot--back { justify-content: center; bottom: 18pt; left: 190pt; right: 190pt; font-size: 6.6pt; white-space: nowrap; }

.s-night { position: absolute; left: 0; top: 0; width: 181pt; height: 100%; }
.s-night[data-night='otherNight'] { left: auto; right: 0; transform: rotate(180deg); }
.s-night ol { position: absolute; left: 0; margin: 0; padding: 0; list-style: none; }
.s-night li { position: relative; width: 126pt; padding-left: 53pt; display: flex; align-items: center; font-weight: 700; line-height: 1.08; }
.s-night li > span:last-child { overflow-wrap: anywhere; }
.s-night li > .art { position: absolute; left: 29pt; top: 50%; transform: translate(-50%, -50%); }
.s-ribbon { position: absolute; left: 128pt; top: 33.5pt; width: 53pt; }
[data-paper='standard'] .s-night h2 { position: absolute; left: 128pt; top: 56pt; width: 53pt; text-align: center; font: 400 33pt/31pt 'IM Fell English SC', Georgia, serif; }
.s-night h2 span { display: block; height: 31pt; }
.s-leaf { display: block; width: 20pt; height: 15pt; }
.s-leaf--large { width: 32pt; height: 24pt; margin: 20pt auto 0; color: #8a6e60; }
.s-middle, .s-recommended { position: absolute; left: 50%; width: 213pt; margin-left: -107pt; color: var(--maroon); text-align: center; }
.s-middle { top: 42pt; }
.s-middle h1, .s-recommended h1 { height: 24pt; line-height: 24pt; overflow: hidden; text-overflow: ellipsis; }
.s-rule { height: 15pt; margin-top: 3pt; display: flex; align-items: center; gap: 4pt; }
.s-rule::before, .s-rule::after { content: ''; flex: 1; border-top: 1.1pt solid var(--maroon); }
.s-middle h2 { font-size: 11pt; line-height: 14pt; margin-top: 7pt; }
.s-notes { position: absolute; top: 74pt; left: 0; right: 0; text-align: left; }
.s-note { display: flex; align-items: center; color: var(--maroon); text-align: left; line-height: 1.38; }
.s-note .art + .art { margin: 0 6pt 0 4pt; }
.s-note p { flex: 1; min-width: 0; white-space: pre-line; overflow-wrap: anywhere; }
.s-none, .s-recommended p { color: #a39d9a; font-size: 8pt; }
.s-none { text-align: center; }
.s-recommended { bottom: 33pt; height: 266pt; }
.s-recommended h1 { font-size: 15pt; }
.s-recommended > div:last-child { display: grid; grid-template-columns: 1fr 1fr; gap: 12pt; text-align: left; margin-top: 12pt; }
.s-recommended h3 { font-size: 10.5pt; line-height: 14pt; margin-bottom: 6pt; }
.s-pick { display: flex; align-items: center; gap: 7pt; }
.s-pick span:last-child { min-width: 0; overflow-wrap: anywhere; line-height: 1.1; }
.s-more { position: absolute; left: 16pt; top: 18pt; font-size: 13pt; }
.s-more-notes { position: absolute; left: 16pt; right: 16pt; top: 60pt; }
`
