import { describe, expect, it } from 'vitest'
import { emptyDoc, newCustomCharacter } from '@/lib/doc'
import { checkerAvailable, checkScript } from '@/lib/scriptCheck'

const doc = (ids: string[], customs = {}) => ({ ...emptyDoc(), characterIds: ids, customs })
const messages = (ids: string[], customs = {}) => checkScript(doc(ids, customs)).map((r) => `${r.severity}: ${r.message}`)
const TB = ['washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'fortuneteller', 'undertaker', 'monk', 'ravenkeeper', 'virgin', 'slayer', 'soldier', 'mayor', 'butler', 'drunk', 'recluse', 'saint', 'poisoner', 'spy', 'scarletwoman', 'baron', 'imp']

// The submodule may be absent, e.g. in the Pages build.
describe.skipIf(!checkerAvailable())('BOTC Script Checker', () => {
  it('reports their rules with their severities', () => {
    expect(messages(['choirboy', 'imp'])).toEqual(expect.arrayContaining(['error: You can not have a Choirboy without a King.', 'error: Less than 11 characters. Script too short.']))
    expect(messages([...TB, 'choirboy', 'king'])).not.toContain('error: You can not have a Choirboy without a King.')
    expect(messages(TB)).toContain('note: This script has alternate win/loss conditions.')
  })
  it('finds no errors in Trouble Brewing', () => expect(messages(TB).filter((m) => m.startsWith('error'))).toEqual([]))
  it('counts homebrew towards its team, without leaking into the next check', () => {
    const c = { ...newCustomCharacter('townsfolk'), id: 'sandrider', name: 'Sandrider', ability: 'x' }
    const without = TB.filter((id) => id !== 'soldier')
    expect(messages(without)).toContain('error: Less than 13 Townsfolk.')
    expect(messages([...without, 'sandrider'], { sandrider: c })).not.toContain('error: Less than 13 Townsfolk.')
    expect(messages(without)).toContain('error: Less than 13 Townsfolk.')
  })
  it('stays quiet on an empty script', () => expect(messages([])).toEqual([]))
})
