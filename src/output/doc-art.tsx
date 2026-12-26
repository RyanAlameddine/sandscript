/** Ornaments of the almanac, drawn here after the printed ones: lace along head and foot, and a flourish under each ability. */
import type { ReactNode } from 'react'

/** The band that runs along the head and foot of every page, in every edition. */
export const Lace = ({ foot = false }: { foot?: boolean }): ReactNode => (
  <svg className={`lace ${foot ? 'lace--foot' : ''}`} aria-hidden="true">
    <defs>
      <pattern id="lace" width="56" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(1.2)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M0 1.5H56" strokeWidth="3" />
        <path d="M28 27C19 27 12 22 12 15 12 10 16 7 20 7 23.5 7 26 9.5 26 12.5 26 15 24 17 21.5 17M28 27C37 27 44 22 44 15 44 10 40 7 36 7 32.5 7 30 9.5 30 12.5 30 15 32 17 34.5 17" />
        <path d="M0 24Q7 30 14 24T28 24T42 24T56 24" strokeWidth="1" />
        <path d="M28 8C30.5 12 30.5 17 28 22 25.5 17 25.5 12 28 8ZM0 9L4 15 0 21-4 15ZM56 9L60 15 56 21 52 15Z" fill="currentColor" stroke="none" />
        <path d="M7 6.5V6.6M49 6.5V6.6M19 12V12.1M37 12V12.1" strokeWidth="2.6" />
      </pattern>
    </defs>
    <rect width="100%" height="36" fill="currentColor" opacity=".13" /><rect width="100%" height="36" fill="url(#lace)" />
  </svg>
)

/** A rule with a bud at its middle, in the colour of the text around it. */
export const Flourish = (): ReactNode => (
  <div className="flourish" aria-hidden="true">
    <i /><svg viewBox="-10 -6 20 12"><path d="M0-5.5C2.6-2 2.6 2 0 5.5-2.6 2-2.6-2 0-5.5ZM-2.6 0C-5-3.6-8-3-9.6 0-8 3-5 3.6-2.6 0ZM2.6 0C5-3.6 8-3 9.6 0 8 3 5 3.6 2.6 0Z" fill="currentColor" /></svg><i />
  </div>
)
