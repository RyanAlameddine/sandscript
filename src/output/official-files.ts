/** The official Script Tool's own files, which vite.config.ts copies to `official/` at every build. Not kept in this repository. */
export const TOOL_FONTS = [
  'DejaVuSans.ttf', 'DejaVuSerif.ttf', 'DumbledorKERNED02-Regular.ttf', 'OFLGoudyStM-Italic.otf', 'OFLGoudyStM.otf', 'TradeGothicLTStd-Bd2.ttf',
  'TradeGothicLTStd.ttf', 'LHF-Unlovable.ttf', 'NotoSansThai-Regular.ttf', 'NotoSansThai-Bold.ttf', 'NotoEmoji-Regular.ttf'
]
/** The tool's own parchment, for the fancy sheets. They do without it if it ever goes. */
export const TOOL_PAPER = 'backgrounds/parchment_new.png'
/** Icons that botc-release lacks, or has an older drawing of. */
export const TOOL_ICONS = [
  'dusk', 'dawn', 'minioninfo', 'demoninfo', 'carousel/wizard_g', 'loric/bootlegger', 'loric/gardener', 'loric/stormcatcher',
  ...['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'].map((team) => `generic/${team}`)
]
