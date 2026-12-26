/** What changes from one fancy sheet to the next: like the printed editions, they share a layout and differ in colour, binding and artwork. */
import type { CORNERS } from './fancy-foliage'

export interface FancyTheme {
  art: keyof typeof CORNERS
  binding: { cloth: string; pattern: string; weave: 'scrolls' | 'ripples' }
  /** Multiplied into the parchment, then how much red, green and blue its stains take away. */
  paper: string
  stain: [number, number, number]
  /** Title from top to bottom, team names on the binding, and small print. */
  title: [string, string]
  spine: string
  ink: string
}

export const FANCY_THEMES = {
  /** After Trouble Brewing. */
  fancy: {
    art: 'brewing', binding: { cloth: '#84182e', pattern: '#5a0e1f', weave: 'scrolls' },
    paper: '#f6efe4', stain: [0.5, 0.58, 0.72], title: ['#8a1420', '#3f060c'], spine: '#eadbc4', ink: '#5a4632'
  },
  /** Arrakis: spice, sand and the blue of its eyes. */
  dune: {
    art: 'arrakis', binding: { cloth: '#1c4c72', pattern: '#143a59', weave: 'ripples' },
    paper: '#f9e7c6', stain: [0.4, 0.55, 0.76], title: ['#cf6f1c', '#7a2f08'], spine: '#f0c98a', ink: '#6b4423'
  }
} satisfies Record<string, FancyTheme>
