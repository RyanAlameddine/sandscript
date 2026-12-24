/** Domain types shared by main, preload and renderer. */

export const TEAMS = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'] as const
export type Team = (typeof TEAMS)[number]

export interface Jinx { id: string; reason: string }

/** App-integration feature; edited as raw data and passed through untouched. */
export interface Special { type: string; name: string; value?: string | number; time?: string; global?: string }

export interface BaseCharacter {
  id: string
  name: string
  team: Team
  ability: string
  edition?: string
  flavor?: string
  firstNightReminder?: string
  otherNightReminder?: string
  reminders: string[]
  remindersGlobal?: string[]
  /** True when the ability changes setup, e.g. "[+2 Outsiders]". */
  setup: boolean
  special?: Special[]
}

export interface OfficialCharacter extends BaseCharacter { source: 'official' }

/** How a homebrew character is illustrated. */
export type CharacterArt =
  | { kind: 'none' }
  /** A built-in glyph from studio/glyphs.ts, tinted with the team colour unless `color` is set. */
  | { kind: 'glyph'; glyph: string; color?: string }
  /** A local picture, stored inside the project as a data: URL. */
  | { kind: 'image'; dataUrl: string }
  /** Public image URLs [regular, flipped alignment] (travellers: [neutral, good, evil]). */
  | { kind: 'url'; urls: string[] }

export interface CustomCharacter extends BaseCharacter {
  source: 'custom'
  art: CharacterArt
  /** Whether it wakes; 0 = never. Positive = position on the official night sheet scale (fractions allowed). */
  firstNight: number
  otherNight: number
  jinxes: Jinx[]
  /** Private design notes. Never exported to script JSON. */
  notes?: string
  updatedAt: number
}

export type Character = OfficialCharacter | CustomCharacter

export interface ScriptMeta {
  name: string
  author: string
  logo?: string
  background?: string
  almanac?: string
  hideTitle?: boolean
  bootlegger: string[]
  /** Folder URL where exported icons will be hosted, e.g. https://example.com/icons */
  imageBaseUrl?: string
}

/** The project document: what a .sandscript file holds. */
export interface ScriptDoc {
  version: 1
  meta: ScriptMeta
  /** Characters on the script, in display order within each team. */
  characterIds: string[]
  /** Homebrew belonging to this project, on the script or benched. */
  customs: Record<string, CustomCharacter>
  /** Manual night orders (ids plus dusk/minioninfo/demoninfo/dawn). Absent = automatic. */
  firstNight?: string[]
  otherNight?: string[]
}

export type NightKey = 'firstNight' | 'otherNight'
export type PageSize = 'A4' | 'Letter'
