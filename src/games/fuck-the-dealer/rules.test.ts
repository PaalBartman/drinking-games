import { describe, expect, it } from 'vitest'
import { makeDeck, mulberry32, shuffle } from '../../shared/rng'
import { STANDARD, init, reduce } from './rules'
import type { Action, State } from './rules'

const g = (value: number): Action => ({ type: 'guess', value })
const next: Action = { type: 'next' }
const play = (s: State, ...actions: Action[]) => actions.reduce(reduce, s)
const P3 = ['Ann', 'Bob', 'Cat']

describe('fuck the dealer', () => {
  it('starts with dealer 0 and guesser 1', () => {
    const s = init(P3, [9])
    expect(s.dealer).toBe(0)
    expect(s.guesser).toBe(1)
  })

  it('right first time: dealer drinks 4', () => {
    const s = reduce(init(P3, [9, 2]), g(9))
    expect(s.outcome).toMatchObject({ drinker: 0, sips: 4, card: 9, kind: 'first' })
    expect(s.played[9]).toBe(1)
    expect(s.deck).toEqual([2])
  })

  it('right second time: dealer drinks 2', () => {
    const s = play(init(P3, [9, 2]), g(5), g(9))
    expect(s.outcome).toMatchObject({ drinker: 0, sips: 2, kind: 'second' })
  })

  it('wrong twice: guesser drinks the difference (card 9, guesses 5 & 12 → 3)', () => {
    const s = play(init(P3, [9, 2]), g(5), g(12))
    expect(s.outcome).toMatchObject({ drinker: 1, sips: 3, kind: 'miss' })
  })

  it('hint says higher or lower correctly', () => {
    expect(reduce(init(P3, [9]), g(5)).hint).toBe('higher')
    expect(reduce(init(P3, [9]), g(13)).hint).toBe('lower')
  })

  it('3 misses in a row pass the deck to the next player', () => {
    // 3 players: guessers 1, 2, 1 miss. Dealer 0 → 1, guessing restarts at 2.
    let s = init(P3, [9, 9, 9, 9])
    s = play(s, g(2), g(3), next)
    expect(s.guesser).toBe(2)
    s = play(s, g(2), g(3), next)
    expect(s.guesser).toBe(1)
    expect(s.wrongStreak).toBe(2)
    s = play(s, g(2), g(3))
    expect(s.outcome!.newDealer).toBe(1)
    expect(s.dealer).toBe(1)
    expect(s.wrongStreak).toBe(0)
    s = reduce(s, next)
    expect(s.guesser).toBe(2)
  })

  it('a correct guess resets the streak', () => {
    const s = play(init(P3, [9, 9, 9]), g(2), g(3), next, g(2), g(3), next, g(2), g(9))
    expect(s.wrongStreak).toBe(0)
    expect(s.outcome!.newDealer).toBeNull()
  })

  it('with 2 players the same person guesses every turn', () => {
    let s = init(['A', 'B'], [5, 6, 7])
    s = play(s, g(5), next)
    expect(s.guesser).toBe(1)
    s = play(s, g(6), next)
    expect(s.guesser).toBe(1)
  })

  it('rejects guesses on values with all 4 played, and out of range', () => {
    const s = play(init(P3, [9, 9, 9, 9, 3]), g(9), next, g(9), next, g(9), next, g(9), next)
    expect(s.played[9]).toBe(4)
    expect(reduce(s, g(9))).toBe(s)
    expect(reduce(s, g(0))).toBe(s)
    expect(reduce(s, g(14))).toBe(s)
    expect(reduce(s, next)).toBe(s)
  })

  it('ends when the deck is empty', () => {
    const s = play(init(P3, [9]), g(9), next)
    expect(s.phase).toBe('over')
    expect(reduce(s, g(9))).toBe(s)
  })

  it('500 random games all end over with 52 played and sane sips', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const rng = mulberry32(seed)
      const players = ['A', 'B', 'C', 'D', 'E'].slice(0, 2 + (seed % 4))
      let s = init(players, shuffle(makeDeck(), rng))
      let steps = 0
      while (s.phase !== 'over' && steps++ < 1000) {
        if (s.phase === 'result') {
          const o = s.outcome!
          expect(o.sips).toBeGreaterThanOrEqual(0)
          if (o.kind === 'miss') expect(o.sips).toBeLessThanOrEqual(12)
          s = reduce(s, next)
          continue
        }
        expect(s.guesser).not.toBe(s.dealer)
        const open = Object.entries(s.played).filter(([, c]) => c < 4).map(([v]) => Number(v))
        s = reduce(s, g(open[Math.floor(rng() * open.length)]))
      }
      expect(s.phase).toBe('over')
      expect(Object.values(s.played).reduce((a, b) => a + b, 0)).toBe(52)
    }
  })

  it('dealer passes from the last seat back to seat 0; guessing restarts after the new dealer', () => {
    // 3 players, force dealer to seat 2 by two rotations of 3 misses each.
    const miss = [g(2), g(3), next]
    let s = init(P3, Array(12).fill(9))
    for (let i = 0; i < 6; i++) s = play(s, ...miss)
    expect(s.dealer).toBe(2)
    expect(s.guesser).toBe(0)
    s = play(s, g(2), g(3), next, g(2), g(3), next, g(2), g(3))
    expect(s.outcome!.newDealer).toBe(0)
    s = reduce(s, next)
    expect(s.dealer).toBe(0)
    expect(s.guesser).toBe(1)
  })

  it('second guess on a value with all 4 played is rejected; first guess stays', () => {
    let s = play(init(P3, [2, 2, 2, 2, 9]), g(2), next, g(2), next, g(2), next, g(2), next)
    s = reduce(s, g(5))
    expect(s.phase).toBe('guess2')
    expect(reduce(s, g(2))).toBe(s)
    expect(reduce(s, g(9)).outcome).toMatchObject({ kind: 'second', drinker: 0, sips: 2 })
  })

  it('repeating the first guess as the second guess is ignored (double tap)', () => {
    const s = reduce(init(P3, [9, 2]), g(5))
    expect(reduce(s, g(5))).toBe(s)
  })
})

describe('fuck the dealer rule options', () => {
  it('ace high: an ace is 14, so 1 is no longer a guess and K is beaten', () => {
    const s = init(P3, [1, 5], { ...STANDARD, aceHigh: true })
    expect(s.deck[0]).toBe(14)
    expect(reduce(s, g(1))).toBe(s)
    expect(reduce(s, g(13))).toMatchObject({ phase: 'guess2', hint: 'higher' })
  })

  it('sips and deck passing follow the chosen numbers', () => {
    const r = { ...STANDARD, firstSips: 6, secondSips: 3, missesToPass: 1 }
    expect(reduce(init(P3, [9, 2], r), g(9)).outcome).toMatchObject({ sips: 6 })
    expect(play(init(P3, [9, 2], r), g(5), g(9)).outcome).toMatchObject({ sips: 3 })
    expect(play(init(P3, [9, 2], r), g(5), g(4)).outcome).toMatchObject({ kind: 'miss', newDealer: 1 })
  })
})
