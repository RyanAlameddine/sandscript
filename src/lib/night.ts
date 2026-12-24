/** Night-order calculation. */
import type { Character, NightKey, ScriptDoc } from '@shared/types'
import { NIGHT_SHEET, isWaking } from './data'
import { scriptCharacters } from './doc'

export const SPECIAL_STEPS: Record<string, { name: string; text: string }> = {
  dusk: { name: 'Dusk', text: 'Check that all eyes are closed. Some Travellers & Fabled act.' },
  minioninfo: { name: 'Minion info', text: 'If there are 7 or more players, wake all Minions: Show the *THIS IS THE DEMON* token. Point to the Demon. Show the *THESE ARE YOUR MINIONS* token. Point to the other Minions.' },
  demoninfo: { name: 'Demon info', text: 'If there are 7 or more players, wake the Demon: Show the *THESE ARE YOUR MINIONS* token. Point to all Minions. Show the *THESE CHARACTERS ARE NOT IN PLAY* token. Show 3 not-in-play good character tokens.' },
  dawn: { name: 'Dawn', text: 'Wait a few seconds. Call for eyes open, then immediately say who died.' }
}
const stepsFor = (night: NightKey): string[] => (night === 'firstNight' ? ['dusk', 'minioninfo', 'demoninfo', 'dawn'] : ['dusk', 'dawn'])

export interface NightStep {
  id: string
  name: string
  /** Storyteller text. `*CAPS*` marks an info token; `:reminder:` marks a reminder-token placement. */
  text: string
  character?: Character
}

/** Position on the official sheet, where a few characters (Leviathan, Vizier) act after dawn. */
const defaultPosition = (id: string, night: NightKey, c?: Character): number => {
  if (c?.source !== 'custom') return NIGHT_SHEET[night].indexOf(id)
  // Other tools number homebrew on longer scales (999 and so on): keep those last, but before dawn.
  const dawn = NIGHT_SHEET[night].indexOf('dawn')
  return c[night] < dawn ? c[night] : dawn - 1 / (1 + c[night])
}

/** Ordered steps for a night. A manual order wins; anything it misses is slotted in by default position. */
export const nightSteps = (doc: ScriptDoc, night: NightKey): NightStep[] => {
  const chars = new Map(scriptCharacters(doc).filter((c) => isWaking(c, night)).map((c) => [c.id, c]))
  const ids = [...stepsFor(night), ...chars.keys()]
  const pos = (id: string): number => defaultPosition(id, night, chars.get(id))
  const automatic = ids.sort((a, b) => pos(a) - pos(b))
  let order = automatic
  const manual = doc[night]
  if (manual) {
    const present = new Set(automatic)
    order = [...new Set(manual)].filter((id) => present.has(id))
    for (const id of automatic) {
      if (order.includes(id)) continue
      const at = order.findIndex((other) => pos(other) > pos(id))
      order.splice(at < 0 ? order.length : at, 0, id)
    }
  }
  return order.map((id) => {
    const character = chars.get(id)
    if (!character) return { id, ...SPECIAL_STEPS[id] }
    const text = (night === 'firstNight' ? character.firstNightReminder : character.otherNightReminder) ?? ''
    return { id, name: character.name, text, character }
  })
}

/**
 * Numeric priority for each waking homebrew character that reproduces the shown order: strictly between its neighbours
 * on the official scale. Officials that a manual order moved out of sequence can't be neighbours, because their own
 * number is fixed, so homebrew is placed around the longest run of officials still in sequence.
 */
export const exportPriorities = (doc: ScriptDoc, night: NightKey): Map<string, number> => {
  const steps = nightSteps(doc, night)
  const isCustom = (s: NightStep): boolean => s.character?.source === 'custom'
  // Dusk is 0 on the scale and priorities must be positive, so nothing can be placed before it by number alone.
  const officials = steps.flatMap((s, index) => (isCustom(s) || s.id === 'dusk' ? [] : [{ index, value: NIGHT_SHEET[night].indexOf(s.id) }]))
  const chains: (typeof officials)[] = []
  let anchors: typeof officials = []
  for (const o of officials) {
    let best: typeof officials = []
    for (const chain of chains) if (chain[chain.length - 1].value < o.value && chain.length > best.length) best = chain
    const chain = [...best, o]
    chains.push(chain)
    if (chain.length > anchors.length) anchors = chain
  }
  const last = anchors[anchors.length - 1]
  const bounds = [{ index: -1, value: 0 }, ...anchors, { index: steps.length, value: (last?.value ?? 0) + 1 }]
  const out = new Map<string, number>()
  for (let b = 1; b < bounds.length; b++) {
    const from = bounds[b - 1]
    const to = bounds[b]
    const run = steps.slice(from.index + 1, to.index).filter(isCustom)
    const digits = run.length < 400 ? 3 : 6
    run.forEach((s, k) => out.set(s.id, Number((from.value + ((to.value - from.value) * (k + 1)) / (run.length + 1)).toFixed(digits))))
  }
  return out
}
