/**
 * Runs the BOTC Script Checker (https://github.com/botcscriptcheck/botcscriptcheck.github.io) on the open script.
 *
 * Their script.js, rules.json and groups.json are used exactly as they are in the vendor/botcscriptcheck submodule.
 * script.js is written for their own page, so it is given a stand-in page here and its results are read back as data.
 * If the submodule isn't checked out, `checkerAvailable` is false and the app simply doesn't show the check.
 */
import type { ScriptDoc } from '@shared/types'
import { scriptCharacters } from './doc'

export interface CheckResult { severity: 'error' | 'warning' | 'note'; message: string }

const files = import.meta.glob<string>(['../../vendor/botcscriptcheck/script.js', '../../vendor/botcscriptcheck/rules.json', '../../vendor/botcscriptcheck/groups.json'], { query: '?raw', import: 'default', eager: true })
const file = (name: string): string | undefined => files[`../../vendor/botcscriptcheck/${name}`]

type Groups = Record<string, string[]>
interface Item { style: { color?: string }; innerHTML: string }
type Check = (script: { id: string }[], groups: Groups) => Item[]

const load = (): { check: Check; groups: Groups } | null => {
  const source = file('script.js')
  const rules = file('rules.json')
  const groups = file('groups.json')
  if (!source || !rules || !groups) return null
  let items: Item[] = []
  const element = { addEventListener() {}, classList: { add() {}, remove() {} }, replaceChildren() { items = [] }, appendChild(item: Item) { items.push(item) } }
  const page = { getElementById: () => element, addEventListener() {}, createElement: (): Item => ({ style: {}, innerHTML: '' }) }
  // Their page loads the data with fetch; it is bundled here, so that request never needs to finish.
  const pending = { then: (): unknown => pending }
  const run = new Function('document', 'window', 'console', 'alert', '__rules', `${source}\n;rules = __rules; return (script, g) => { groups = g; checkScript(script) }`)(
    page, { fetch: () => pending }, { log() {}, error() {} }, () => undefined, JSON.parse(rules)
  ) as (script: { id: string }[], groups: Groups) => void
  return { groups: JSON.parse(groups) as Groups, check: (script, g) => { items = []; run(script, g); return items } }
}

const checker = (() => { try { return load() } catch (e) { console.error('The script checker could not start.', e); return null } })()
export const checkerAvailable = checker !== null

export const checkScript = (doc: ScriptDoc): CheckResult[] => {
  const characters = scriptCharacters(doc)
  if (!checker || !characters.length) return []
  // The checker only knows the official characters in its lists. Homebrew and newer officials join their team's list, so team counts are right.
  const groups = { ...checker.groups }
  for (const c of characters) {
    const team = `.${c.team}`
    if (groups[team] && !groups[team].includes(c.id)) groups[team] = [...groups[team], c.id]
  }
  return checker.check(characters.map((c) => ({ id: c.id })), groups).map((item) => ({
    severity: item.style.color === 'red' ? 'error' : item.style.color === 'yellow' ? 'warning' : 'note', message: item.innerHTML
  }))
}
