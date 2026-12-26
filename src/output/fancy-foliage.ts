/** The fancy sheets' drawings, as SVG so they print sharp at any size: an emblem to stand beside the title, and a spray for either side of the seal at the foot. Each edition has its own set. */
import { arrakis } from './fancy-arrakis'
import { brewing } from './fancy-brewing'

/** Three drawings: 44 by 28 mm beside the title, and two of 66 by 26 mm along the bottom edge. Those of Arrakis are 86 long, the extra 20 at their inner ends. */
export interface Corners { emblem: string; left: string; right: string }

export const CORNERS: Record<'brewing' | 'arrakis', () => Corners> = { brewing, arrakis }
