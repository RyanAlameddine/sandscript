/** Export checks: limits of the official script format, and gaps in homebrew characters. Not a design critique. */
import type { Character, ScriptDoc } from '@shared/types'
import { activeJinxes, scriptCharacters } from './doc'
import { imageFor } from './scriptJson'

export interface Issue {
  id: string
  /** error: the export would be invalid. warning: likely a mistake. info: a suggestion. */
  severity: 'error' | 'warning' | 'info'
  message: string
  /** Open this homebrew character to fix it. */
  characterId?: string
  /** One-click fix: add this official character. */
  addId?: string
}

export const validate = (doc: ScriptDoc): Issue[] => {
  const issues: Issue[] = []
  const chars = scriptCharacters(doc)
  const has = (id: string): boolean => doc.characterIds.includes(id)
  const add = (issue: Issue): void => void issues.push(issue)

  if (doc.meta.name.trim().length > 50) add({ id: 'name-long', severity: 'error', message: 'The script name is over 50 characters.' })
  if (doc.meta.author.trim().length > 50) add({ id: 'author-long', severity: 'error', message: 'The author name is over 50 characters.' })
  if (doc.meta.bootlegger.length > 10) add({ id: 'rules-many', severity: 'error', message: 'A script can hold at most 10 homebrew rules.' })
  if (chars.length && chars.length < 4) add({ id: 'few', severity: 'error', message: 'The official app needs at least 4 characters.' })

  if (chars.length > 200) add({ id: 'many', severity: 'error', message: 'The official app allows at most 200 characters.' })
  for (const [key, label] of [['logo', 'logo'], ['background', 'background'], ['almanac', 'almanac']] as const) {
    if ((doc.meta[key]?.trim().length ?? 0) > 250) add({ id: `${key}-long`, severity: 'error', message: `The ${label} link is over 250 characters.` })
  }

  const custom = chars.filter((c) => c.source === 'custom')
  for (const c of custom) checkCustom(doc, c, add)

  if ((custom.length || doc.meta.bootlegger.length) && !has('bootlegger')) add({ id: 'bootlegger', severity: 'info', message: 'This script has homebrew. Add the Bootlegger so players know.', addId: 'bootlegger' })
  if (activeJinxes(doc).length && !has('djinn')) add({ id: 'djinn', severity: 'info', message: 'This script has jinxes. Add the Djinn so players know.', addId: 'djinn' })
  const rank = { error: 0, warning: 1, info: 2 }
  return issues.sort((a, b) => rank[a.severity] - rank[b.severity])
}

/** Field-level problems for one homebrew character; also used live in the studio. */
export const checkCustom = (doc: ScriptDoc, c: Character, add: (i: Issue) => void): void => {
  if (c.source !== 'custom') return
  const label = c.name.trim() || 'Unnamed character'
  const issue = (key: string, severity: Issue['severity'], text: string): void => add({ id: `${c.id}-${key}`, severity, message: `${label}: ${text}`, characterId: c.id })
  if (!c.name.trim()) issue('name', 'error', 'needs a name.')
  if (c.name.trim().length > 30) issue('name-long', 'error', 'name is over 30 characters.')
  if (!c.ability.trim()) issue('ability', 'error', 'needs an ability.')
  if (c.ability.trim().length > 250) issue('ability-long', 'error', `ability is ${c.ability.trim().length} characters; the limit is 250.`)
  if ((c.flavor ?? '').trim().length > 500) issue('flavor-long', 'error', 'flavour text is over 500 characters.')
  if ((c.firstNightReminder ?? '').trim().length > 500 || (c.otherNightReminder ?? '').trim().length > 500) issue('night-long', 'error', 'night instructions are over 500 characters.')
  if (c.reminders.length > 20 || (c.remindersGlobal ?? []).length > 20) issue('reminders-many', 'error', 'has more than 20 reminder tokens.')
  if (c.reminders.some((r) => r.length > 30) || (c.remindersGlobal ?? []).some((r) => r.length > 25)) issue('reminders-long', 'error', 'has a reminder token that is too long.')
  if (c.jinxes.some((j) => j.reason.trim().length > 500)) issue('jinx-long', 'error', 'has a jinx over 500 characters.')
  if (c.firstNight > 0 && !c.firstNightReminder?.trim()) issue('first-text', 'warning', 'wakes on the first night but has no Storyteller instruction.')
  if (c.otherNight > 0 && !c.otherNightReminder?.trim()) issue('other-text', 'warning', 'wakes on other nights but has no Storyteller instruction.')
  if (c.art.kind === 'none') issue('art', 'info', 'has no icon yet.')
  else if (!imageFor(doc, c)) issue('art-local', 'info', 'its icon is only on this computer. Host it to show it in the official app (see Export).')
  if (!c.setup && /\[[^\]]+\]/.test(c.ability)) issue('setup', 'warning', 'has [setup text] but “Changes setup” is off.')
}
