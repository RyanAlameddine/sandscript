/** Scripts used by sheet.mjs: small, full with wordy homebrew, and oversized. */
const homebrew = (id, name, team, ability, extra = {}) => ({
  source: 'custom', id, name, team, ability, flavor: '', firstNight: 0, otherNight: 0, firstNightReminder: '', otherNightReminder: '',
  reminders: [], remindersGlobal: [], setup: false, jinxes: [], art: { kind: 'glyph', glyph: 'sun' }, notes: 'PRIVATE-NOTE', updatedAt: 1, ...extra
})
export const HOMEBREW = [
  homebrew('reverendmother', 'Reverend Mother', 'townsfolk', 'Each night, choose a player: you learn if their ability woke them tonight. If you choose the Demon, they learn that a Reverend Mother is in play & you are drunk tomorrow.', {
    flavor: 'Fear is a small door. I have been through it so often that the hinges no longer complain.', firstNight: 45.5, otherNight: 60.5,
    firstNightReminder: 'The Reverend Mother chooses a player. Nod if that player woke tonight. If they chose the Demon, show the *THIS CHARACTER SELECTED YOU* token to the Demon and mark the Mother :reminder:',
    otherNightReminder: 'The Reverend Mother chooses a player. Nod if that player woke tonight.', reminders: ['Drunk', 'Chosen by the Mother'], jinxes: [{ id: 'imp', reason: 'If the Imp chooses the Reverend Mother, she learns which player chose her.' }]
  }),
  homebrew('sandrider', 'Sandrider', 'townsfolk', 'Once per game, during the day, publicly choose 2 players: tonight, if either is evil, no one can die. If both are good, the Demon kills an extra player.', { reminders: ['Riding', 'No ability'], otherNight: 30.5, flavor: 'Walk without rhythm.' }),
  homebrew('watermaster', 'Keeper of the Hidden Cistern', 'outsider', 'You do not know which 2 players share your water. If either is executed, you are poisoned until dusk. [+1 Outsider]', { setup: true, reminders: ['Shares water', 'Shares water', 'Poisoned'], art: { kind: 'none' } }),
  homebrew('facedancer', 'Face Dancer', 'minion', 'You start knowing 3 not-in-play characters. Each night*, you may become one of them: you gain that ability until dawn, & if it is a Townsfolk, their neighbours are drunk.', { firstNight: 12.5, otherNight: 14.5, firstNightReminder: 'Show 3 not-in-play character tokens.', reminders: ['Drunk', 'Drunk', 'Is the character'] }),
  homebrew('oldmanofthedesert', 'Old Man of the Desert', 'demon', 'Each night*, choose a player: they die. If you were not nominated today, choose again: that player is poisoned until dusk. The 1st time you would be executed, a sandworm takes your killer instead.', { otherNight: 33.5, otherNightReminder: 'The Old Man chooses a player. :reminder: If he was not nominated today, he chooses again. :reminder:', reminders: ['Dead', 'Poisoned', 'Worm sign'], flavor: 'He was here before the wells, and he will be here after them.' })
]
const customs = Object.fromEntries(HOMEBREW.map((c) => [c.id, c]))
const doc = (name, characterIds, extra = {}, meta = {}) => ({ version: 1, meta: { name, author: 'Chani K.', bootlegger: [], ...meta }, characterIds, customs: {}, ...extra })

export const SMALL = doc('Sietch Night', ['washerwoman', 'empath', 'butler', 'poisoner', 'imp'])
const FULL_IDS = [
  'washerwoman', 'investigator', 'empath', 'fortuneteller', 'reverendmother', 'sandrider', 'innkeeper', 'courtier', 'philosopher', 'gossip', 'savant', 'cannibal', 'ravenkeeper',
  'drunk', 'watermaster', 'moonchild', 'mutant', 'poisoner', 'facedancer', 'cerenovus', 'scarletwoman', 'imp', 'oldmanofthedesert', 'fanggu', 'vigormortis'
]
export const FULL = doc('The Spice Must Flow', FULL_IDS, { customs })
export const EXTRAS = doc('The Spice Must Flow', [...FULL_IDS, 'bootlegger', 'spiritofivory', 'beggar', 'gunslinger'], { customs }, { bootlegger: ['The Storyteller may call for a sandstorm once per game: for one minute, nobody may speak.', 'Players who share water always count as neighbours.'] })
export const AFTERDAWN = doc('After Dawn', [...FULL_IDS, 'leviathan', 'vizier'], { customs })
export const HUGE = doc('Forty Fremen & a very long name for one', [
  ...FULL_IDS, 'alchemist', 'chef', 'clockmaker', 'dreamer', 'flowergirl', 'towncrier', 'oracle', 'juggler', 'saint', 'recluse', 'spy', 'baron', 'marionette', 'lleech', 'legion'
], { customs })
