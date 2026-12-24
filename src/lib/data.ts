/** Bundled official characters, night sheet and jinxes. */
import jinxData from '@official/resources/data/jinxes.json'
import nightData from '@official/resources/data/nightsheet.json'
import roleData from '@official/resources/data/roles.json'
import type { Character, OfficialCharacter, Team } from '@shared/types'

export const OFFICIAL: OfficialCharacter[] = (roleData as Omit<OfficialCharacter, 'source'>[]).map((role) => ({
  ...role,
  reminders: role.reminders ?? [],
  setup: role.setup ?? false,
  source: 'official'
}))

export const OFFICIAL_BY_ID: ReadonlyMap<string, OfficialCharacter> = new Map(OFFICIAL.map((c) => [c.id, c]))

export const NIGHT_SHEET: { firstNight: string[]; otherNight: string[] } = nightData

/** Official jinxes as unordered pairs. */
export const OFFICIAL_JINXES: { a: string; b: string; reason: string }[] = jinxData.flatMap((entry) =>
  entry.jinx.map((j) => ({ a: entry.id, b: j.id, reason: j.reason }))
)

export const EDITIONS: { id: string; name: string; short: string }[] = [
  { id: 'tb', name: 'Trouble Brewing', short: 'TB' },
  { id: 'bmr', name: 'Bad Moon Rising', short: 'BMR' },
  { id: 'snv', name: 'Sects & Violets', short: 'S&V' },
  { id: 'carousel', name: 'The Carousel', short: 'Carousel' },
  { id: 'fabled', name: 'Fabled', short: 'Fabled' },
  { id: 'loric', name: 'Loric', short: 'Loric' }
]

export interface TeamInfo { id: Team; name: string; plural: string; side: 'good' | 'evil' | 'none'; /** Usual count on a full script. */ target: number }
export const TEAM_INFO: Record<Team, TeamInfo> = {
  townsfolk: { id: 'townsfolk', name: 'Townsfolk', plural: 'Townsfolk', side: 'good', target: 13 },
  outsider: { id: 'outsider', name: 'Outsider', plural: 'Outsiders', side: 'good', target: 4 },
  minion: { id: 'minion', name: 'Minion', plural: 'Minions', side: 'evil', target: 4 },
  demon: { id: 'demon', name: 'Demon', plural: 'Demons', side: 'evil', target: 4 },
  traveller: { id: 'traveller', name: 'Traveller', plural: 'Travellers', side: 'none', target: 0 },
  fabled: { id: 'fabled', name: 'Fabled', plural: 'Fabled', side: 'none', target: 0 },
  loric: { id: 'loric', name: 'Loric', plural: 'Loric', side: 'none', target: 0 }
}

/** Players → [townsfolk, outsiders, minions, demons]. */
export const SETUP_COUNTS: Record<number, [number, number, number, number]> = {
  5: [3, 0, 1, 1], 6: [3, 1, 1, 1], 7: [5, 0, 1, 1], 8: [5, 1, 1, 1], 9: [5, 2, 1, 1], 10: [7, 0, 2, 1],
  11: [7, 1, 2, 1], 12: [7, 2, 2, 1], 13: [9, 0, 3, 1], 14: [9, 1, 3, 1], 15: [9, 2, 3, 1]
}

/** Legacy ids such as "fang_gu" or "Lil' Monsta" → "fanggu", "lilmonsta". */
export const normalizeId = (raw: string): string =>
  raw.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 50)

export const isWaking = (c: Character, night: 'firstNight' | 'otherNight'): boolean =>
  c.source === 'official' ? NIGHT_SHEET[night].includes(c.id) : c[night] > 0
