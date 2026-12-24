/** View state shared by the three parts of the Build screen. Never saved. */
import type { Team } from '@shared/types'
import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { useStore } from '../store'

/** Where a character dragged from the library would land. `id` is null for an empty team. */
export interface DropSpot { team: Team; id: string | null; after: boolean }

interface BuildState {
  team: Team | null
  /** An EDITIONS id, or 'homebrew'. */
  edition: string | null
  /** Small screens show one of the two. */
  pane: 'library' | 'script'
  /** Below 1100 px the inspector is a sheet that opens on request. */
  sheet: boolean
  drop: DropSpot | null
}

export const useBuild = create<BuildState>()(() => ({ team: null, edition: null, pane: 'script', sheet: false, drop: null }))

const useMedia = (query: string): boolean =>
  useSyncExternalStore(
    (changed) => { const m = matchMedia(query); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed) },
    () => matchMedia(query).matches
  )
const NARROW = '(max-width: 1100px)'
export const useNarrow = (): boolean => useMedia(NARROW)
export const usePanes = (): boolean => useMedia('(max-width: 800px)')

/** Shows a character's details; null shows "Before you export". */
export const inspect = (id: string | null): void => {
  useStore.getState().select(id)
  if (matchMedia(NARROW).matches) useBuild.setState({ sheet: true })
}
/** After adding or removing: follow along in the side panel, but never cover the screen for it. */
export const follow = (id: string): void => { if (!matchMedia(NARROW).matches) useStore.getState().select(id) }

export const browse = (team: Team | null): void => {
  useBuild.setState({ pane: 'library', team, edition: null })
  requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-search]')?.focus())
}
