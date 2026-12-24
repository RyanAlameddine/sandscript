/** Colours for drawn icons. */
import type { Team } from '../shared/types'

/** Print colours of the official icons. */
export const TEAM_INK: Record<Team, string> = {
  townsfolk: '#1f65a8', outsider: '#3b8fb5', minion: '#a02a24', demon: '#7e1414', traveller: '#7a4a9c', fabled: '#a87b16', loric: '#4c7a35'
}
export const INKS: { name: string; color: string }[] = [
  { name: 'Black', color: '#2b2118' }, { name: 'Blue', color: '#1f65a8' }, { name: 'Teal', color: '#1b7078' }, { name: 'Green', color: '#4c7a35' },
  { name: 'Gold', color: '#9a6d0e' }, { name: 'Rust', color: '#b0500f' }, { name: 'Red', color: '#8f1d1a' }, { name: 'Violet', color: '#6d3f8f' }
]
