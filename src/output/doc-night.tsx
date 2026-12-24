/** The Storyteller's night sheet: first night, then other nights, each starting its own page. */
import type { NightKey, PageSize, ScriptDoc } from '@shared/types'
import type { ReactNode } from 'react'
import { nightSteps, type NightStep } from '../lib/night'
import type { PaperStyle } from './doc-css'
import { PAPER, flow, overflows, type Block, type FlowPage } from './doc-flow'
import { lineCount, measuredNight } from './doc-metrics'
import { Art, PAD, Page, bodyRoom, displayName, nightText, pt, spread } from './doc-parts'

const NIGHTS: { key: NightKey; title: string }[] = [{ key: 'firstNight', title: 'First night' }, { key: 'otherNight', title: 'Other nights' }]
const NAME = 104

/** Small signs for the steps that aren't characters. */
export const StepSign = ({ id, size }: { id: string; size: string }): ReactNode => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="step__sign">
    {id === 'dusk' && <path d="M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500Z" />}
    {id === 'dawn' && <path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 5.500v3M4.500 10l2 1.700M19.500 10l-2 1.700" />}
    {(id === 'minioninfo' || id === 'demoninfo') && <><circle cx="12" cy="12" r="8.500" /><path d="M12 11v5M12 8v.1" /></>}
  </svg>
)

export const layoutNight = (doc: ScriptDoc, night: NightKey, size: PageSize, paper: PaperStyle): { b: number; art: number; row: number; pages: FlowPage[] } => {
  const steps = nightSteps(doc, night)
  const attempt = (b: number): { b: number; art: number; row: number; pages: FlowPage[] } => {
    const art = b * 2.9
    const row = b * 0.32
    const width = PAPER[size].w - PAD * 2 - b * 1.7 - art - NAME - 21
    const block = (step: NightStep, i: number): Block => {
      const name = step.character ? displayName(step.character) : step.name
      const text = measuredNight(step.text.trim())
      const h = Math.max(art, lineCount(name, 'name', b * 1.12, NAME) * b * 1.3, text ? lineCount(text, 'body', b, width) * b * 1.22 : 0) + row * 2 + 0.75
      return {
        key: step.id, h, stretch: 2,
        render: () => (
          <div key={step.id} className={`step ${step.character ? '' : 'step--special'}`} data-team={step.character?.team} data-block={step.id}>
            <span className="step__n">{i + 1}</span>
            {step.character ? <Art character={step.character} size={art} /> : <StepSign id={step.id} size={pt(b * 1.9)} />}
            <h3>{name}</h3>
            <p className="copy">{nightText(step.text.trim())}</p>
          </div>
        )
      }
    }
    const room = bodyRoom(size, paper, true)
    return { b, art, row, pages: flow(steps.map(block), room, 0) }
  }
  const sizes = [11, 10.5, 10, 9.5, 9, 8.5, 8.25, 8]
  const fewest = attempt(8).pages.length
  return sizes.map(attempt).find((a) => a.pages.length <= fewest && !overflows(a.pages)) ?? [7, 6, 5, 4].map(attempt).find((a) => !overflows(a.pages)) ?? attempt(4)
}

export const NightPages = ({ doc, size, paper }: { doc: ScriptDoc; size: PageSize; paper: PaperStyle }): ReactNode => {
  const nights = NIGHTS.map((n) => ({ ...n, layout: layoutNight(doc, n.key, size, paper) }))
  return nights.map(({ key, title, layout: { b, art, row, pages } }) =>
    pages.map((page, i) => {
      const { extra, spare } = spread(page, b * 0.7)
      return (
        <Page key={`${key}${i}`} doc={doc} size={size} paper={paper} sky="night" index={i} count={pages.length} compact heading={title} spare={spare}
          style={{ '--b': pt(b), '--art': pt(art), '--row': pt(row + extra), '--name': pt(NAME), '--between': '0pt' }}>
          {page.blocks.map((block) => block.render(extra))}
        </Page>
      )
    })
  )
}
