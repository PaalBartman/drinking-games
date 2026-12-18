import { describe, expect, it } from 'vitest'
import { makeDeck, mulberry32, rollDice, rollDie, seqRng, shuffle } from './rng'

describe('rng', () => {
  it('rollDie maps [0,1) to 1..6', () => {
    const rng = seqRng([0, 0.999])
    expect(rollDie(rng)).toBe(1)
    expect(rollDie(rng)).toBe(6)
  })

  it('rollDice returns n dice in range', () => {
    const dice = rollDice(100, mulberry32(1))
    expect(dice).toHaveLength(100)
    expect(dice.every((d) => d >= 1 && d <= 6)).toBe(true)
  })

  it('makeDeck has 52 cards, 4 of each 1..13 (ace low)', () => {
    const deck = makeDeck()
    expect(deck).toHaveLength(52)
    for (let v = 1; v <= 13; v++) expect(deck.filter((c) => c === v)).toHaveLength(4)
  })

  it('shuffle keeps the multiset and does not mutate', () => {
    const deck = makeDeck()
    const copy = deck.slice()
    const out = shuffle(deck, mulberry32(42))
    expect(deck).toEqual(copy)
    expect(out).not.toBe(deck)
    expect(out.slice().sort((a, b) => a - b)).toEqual(copy)
    expect(out).not.toEqual(copy)
  })

  it('mulberry32 is deterministic and in [0,1)', () => {
    const a = mulberry32(7)
    const b = mulberry32(7)
    for (let i = 0; i < 1000; i++) {
      const x = a()
      expect(x).toBe(b())
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})
