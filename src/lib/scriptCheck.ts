/**
 * Runs the BOTC Script Checker (https://github.com/botcscriptcheck/botcscriptcheck.github.io) on the open script.
 *
 * Their script.js, rules.json and groups.json are used exactly as they are in the vendor/botcscriptcheck submodule.
 * script.js is written for their own page, so it is given a stand-in page here and its results are read back as data.
 * A local build bundles them. The published build leaves the submodule out, because it has no licence to redistribute,
 * and loads the same files from the authors' repository instead, pinned to the submodule's commit so they can't change.
 */
import type { ScriptDoc } from '@shared/types'
import { scriptCharacters } from './doc'

export interface CheckResult { severity: 'error' | 'warning' | 'note'; message: string }

const files = import.meta.glob<string>(['../../vendor/botcscriptcheck/script.js', '../../vendor/botcscriptcheck/rules.json', '../../vendor/botcscriptcheck/groups.json'], { query: '?raw', import: 'default', eager: true })
const NAMES = ['script.js', 'rules.json', 'groups.json'] as const
type Files = Partial<Record<(typeof NAMES)[number], string>>
const bundled: Files = Object.fromEntries(NAMES.map((name) => [name, files[`../../vendor/botcscriptcheck/${name}`]]))
/** Set by vite.config.ts: the submodule's commit. */
declare const __CHECKER_COMMIT__: string
const download = async (): Promise<Files> =>
  Object.fromEntries(await Promise.all(NAMES.map(async (name) => {
    const response = await fetch(`https://raw.githubusercontent.com/botcscriptcheck/botcscriptcheck.github.io/${__CHECKER_COMMIT__}/${name}`)
    if (!response.ok) throw new Error(`${name}: ${response.status}`)
    return [name, await response.text()]
  })))

type Groups = Record<string, string[]>
interface Item { style: { color?: string }; innerHTML: string }
type Check = (script: { id: string }[], groups: Groups) => Item[]

type Checker = { check: Check; groups: Groups }
const create = ({ 'script.js': source, 'rules.json': rules, 'groups.json': groups }: Files): Checker | null => {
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

let checker = create(bundled)
export const checkerAvailable = (): boolean => checker !== null
let loading: Promise<boolean> | undefined
/** Resolves true once checkScript works. A failed download is retried on the next call. */
export const loadChecker = (): Promise<boolean> => {
  if (checker) return Promise.resolve(true)
  return (loading ??= download().then((f) => { checker = create(f); return checker !== null }).catch(() => { loading = undefined; return false }))
}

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
