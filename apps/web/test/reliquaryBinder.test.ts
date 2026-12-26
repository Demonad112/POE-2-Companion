import { describe, expect, it } from 'vitest'
import { RELIQUARY_CARDS, RELIQUARY_CARD_IDS } from '@/data/reliquary'
import { cardDo } from '@/data/reliquaryDetails'
import { ACTS, actCards, actGains, binderState, claimChange, openPicks, shortReward } from '@/lib/reliquaryBinder'

const card = (id: string) => RELIQUARY_CARDS.find((c) => c.id === `campaign-${id}`)!
const acts = (...n: number[]) => RELIQUARY_CARDS.filter((c) => n.includes(c.act)).map((c) => c.id)
const names = (cards: readonly { name: string }[]) => cards.map((c) => c.name)

describe('reliquary binder: where the player is', () => {
  it('starts on the first card with nothing missed', () => {
    const s = binderState(new Set())
    expect([s.now, s.next?.name, s.missed]).toEqual([1, 'Beira', []])
  })

  it('does not call a card missed while its act is still the current one', () => {
    const s = binderState(new Set(['campaign-a1-candlemass']))
    expect([s.now, s.next?.name, s.missed.length]).toEqual([1, 'Beira', 0])
  })

  it('calls a card missed once a later act has a claimed card, and keeps the next card in that act', () => {
    const lit = new Set([...acts(1, 2).filter((id) => id !== 'campaign-a1-una-lute'), 'campaign-a3-silverfist'])
    const s = binderState(lit)
    expect([s.now, s.next?.name, names(s.missed)]).toEqual([3, "Servi's Venom", ["Una's Lute"]])
  })

  it('moves on when an act is complete, then sends the player back for what was missed', () => {
    expect(binderState(new Set(acts(1))).now).toBe(2)
    const allBut = new Set(RELIQUARY_CARD_IDS.filter((id) => id !== 'campaign-a2-kabala'))
    expect(binderState(allBut).next?.name).toBe('Kabala')
  })

  it('has no next card with all 26 claimed, and ignores ticks that are not cards', () => {
    expect(binderState(new Set(RELIQUARY_CARD_IDS))).toEqual({ now: 6, missed: [], next: null })
    expect(binderState(new Set(['campaign-a5-undercroft'])).now).toBe(1)
  })
})

describe('reliquary binder: words', () => {
  it('has a short instruction for every card that fits beside it', () => {
    for (const c of RELIQUARY_CARDS) {
      expect(cardDo(c.id), c.id).toBeTruthy()
      expect(cardDo(c.id).length, c.id).toBeLessThanOrEqual(45)
    }
  })

  it('shortens rewards and says when a bonus is still open', () => {
    expect(shortReward(card('a1-crowbell'))).toBe('+2 points')
    expect(shortReward(card('a3-blackjaw'))).toBe('+10% Fire Res')
    expect(shortReward(card('a3-venom-crypts'))).toBe('Choose a bonus')
    expect(shortReward(card('a3-venom-crypts'), [1])).toBe('Bonus picked')
    expect(shortReward(card('a4-tattoos'), [1, null, 0])).toBe('Choose 3 bonuses')
  })

  it('counts open picks', () => {
    expect(openPicks(card('a1-beira'))).toBe(0)
    expect(openPicks(card('a4-tattoos'), [null, 1])).toBe(2)
  })

  it('says what a claim changed', () => {
    const lit = new Set(['campaign-a1-king-in-the-mists'])
    expect(claimChange(card('a3-ignagduk'), lit, {})).toBe('Spirit 30 to 60')
    expect(claimChange(card('a1-crowbell'), lit, {})).toBe('Weapon set points 0 to 2')
    expect(claimChange(card('a1-beira'), lit, {})).toBe('+10% Cold Resistance')
  })

  it('sums up each act', () => {
    expect(actGains(3)).toBe('+4 points, +30 Spirit, +10% Fire Res, 1 bonus pick')
    expect(ACTS.reduce((n, a) => n + actCards(a).length, 0)).toBe(26)
  })
})
