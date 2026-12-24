import { TEAMS, type Character } from '@shared/types'
import { normalizeId } from '../lib/data'

export interface Hit { character: Character; byName: boolean }

const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase()
export const words = (query: string): string[] => fold(query).split(/\s+/).filter(Boolean)

/** Best match first: names that start with the query, then other name matches, then abilities containing every word. */
export const search = (pool: Character[], query: string): Hit[] => {
  const terms = words(query)
  if (!terms.length) return []
  const key = normalizeId(query)
  const phrase = terms.join(' ')
  const scored: { character: Character; score: number }[] = []
  for (const character of pool) {
    const name = normalizeId(character.name)
    const ability = fold(character.ability)
    let score = -1
    if (key && name === key) score = 0
    else if (key && name.startsWith(key)) score = 1
    else if (key && fold(character.name).split(/[\s-]+/).some((w) => normalizeId(w).startsWith(key))) score = 2
    else if (key && name.includes(key)) score = 3
    else if (ability.includes(phrase)) score = 4
    else if (terms.every((t) => ability.includes(t) || fold(character.name).includes(t))) score = 5
    if (score >= 0) scored.push({ character, score })
  }
  return scored
    .sort((a, b) => a.score - b.score || TEAMS.indexOf(a.character.team) - TEAMS.indexOf(b.character.team) || a.character.name.localeCompare(b.character.name))
    .map(({ character, score }) => ({ character, byName: score < 4 }))
}
