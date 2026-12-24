/** Drawn scenery for the desert paper: flat shapes in a few sand tones, so it prints cleanly on any printer. */
import type { ReactNode } from 'react'

export type Sky = 'day' | 'night'
const DAY = { sky: '#f0d9b2', disc: '#d9803f', far: '#e6c391', light: '#f3dfbb', shade: '#cf9f67', near: '#faf4e6', nearShade: '#e3c79b', line: '#c0935c', floor: ['#f6e7cc', '#ead3ad', '#f3dfbb', '#dfbb8a', '#ecd1a6'] }
const NIGHT = { sky: '#cdd3d2', disc: '#f7f1e2', far: '#b7bfbf', light: '#dedccf', shade: '#8f9a9d', near: '#faf4e6', nearShade: '#cbc8ba', line: '#9a9d97', floor: ['#ebe7da', '#d6d4c8', '#dedccf', '#b4b8b4', '#c6c9c3'] }

/** The top of the page: sky, sun (or two moons) and dunes whose nearest slope is the paper itself. */
export const Horizon = ({ sky = 'day', slim = false }: { sky?: Sky; slim?: boolean }): ReactNode => {
  const c = sky === 'day' ? DAY : NIGHT
  return (
    <svg className={`horizon ${slim ? 'horizon--slim' : ''}`} viewBox={slim ? '0 60 1000 110' : '0 0 1000 170'} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {/* Everything but the paper-coloured slope stops short of the lower edge, where it would show as a hairline. */}
      <rect x="-200" y="-400" width="1400" height="550" fill={c.sky} />
      {slim ? null : sky === 'day' ? <circle cx="842" cy="70" r="37" fill={c.disc} /> : <><circle cx="846" cy="52" r="24" fill={c.disc} /><circle cx="908" cy="34" r="9" fill={c.disc} /></>}
      <path d="M-200 118C-60 112 60 100 170 103 300 107 380 92 500 96 640 101 700 86 800 90 900 94 1010 104 1200 98V152H-200Z" fill={c.far} />
      <path d="M380 170C520 158 610 84 716 76 800 94 900 128 1200 136V166H392Z" fill={c.light} />
      <path d="M716 76C730 92 700 104 720 118 742 132 712 146 640 166H1200V136C900 128 800 94 716 76Z" fill={c.shade} />
      {!slim && <><path d="M-200 128C-40 126 110 112 236 106 330 116 450 148 590 166H-200Z" fill={c.near} />
      <path d="M236 106C252 118 226 128 252 138 284 150 326 154 346 166H590C450 148 330 116 236 106Z" fill={c.nearShade} /></>}
      <path d="M-200 166C200 154 420 169 640 159 800 151 1000 158 1200 150V210H-200Z" fill={c.near} />
      <g fill="none" stroke={c.line} strokeWidth=".7" opacity=".7">
        {!slim && <><path d="M-20 142C60 140 130 133 206 124" /><path d="M20 150C90 148 150 142 218 134" /><path d="M70 157C120 156 180 151 232 145" /></>}
        <path d="M560 146C610 134 660 112 694 98" /><path d="M590 150C630 140 670 122 700 110" />
      </g>
    </svg>
  )
}

/** Fills what is left at the foot of a short page. */
export const Foreground = ({ sky = 'day', height }: { sky?: Sky; height: number }): ReactNode => {
  const c = sky === 'day' ? DAY : NIGHT
  return (
    <svg className="foreground" style={{ height: `${height}pt` }} viewBox="0 0 1000 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M-200 150C60 140 210 40 372 26 520 60 700 150 1200 168V900H-200Z" fill={c.floor[0]} />
      <path d="M372 26C402 56 350 84 388 116 430 150 380 190 300 236 240 270 180 300 120 330H1200V168C700 150 520 60 372 26Z" fill={c.floor[1]} />
      <path d="M100 420C380 380 560 200 772 178 860 206 960 250 1200 262V900H100Z" fill={c.floor[2]} />
      <path d="M772 178C800 206 752 230 790 262 830 296 770 340 640 420V900H1200V262C960 250 860 206 772 178Z" fill={c.floor[3]} />
      <path d="M-200 330C40 322 240 300 420 330 600 360 760 410 1200 396V900H-200Z" fill={c.floor[4]} />
      <g fill="none" stroke={c.line} strokeWidth="1" opacity=".55">
        <path d="M60 178C160 160 250 110 330 74" /><path d="M90 200C190 180 270 136 340 104" /><path d="M130 222C220 202 300 166 352 136" />
        <path d="M430 326C540 296 640 244 736 214" /><path d="M470 338C570 310 660 268 744 242" />
        <path d="M-20 356C160 344 300 350 440 372" /><path d="M-20 378C140 368 280 374 400 392" />
      </g>
    </svg>
  )
}
