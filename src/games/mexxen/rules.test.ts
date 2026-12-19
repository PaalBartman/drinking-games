import { describe, expect, it } from 'vitest'
import { MEX, STANDARD, init, label, reduce, score } from './rules'
import type { Action, State } from './rules'

const roll = (a: number, b: number): Action => ({ type: 'roll', dice: [a, b] })
const stop: Action = { type: 'stop' }
const play = (s: State, ...actions: Action[]) => actions.reduce(reduce, s)
const P3 = ['Ann', 'Bob', 'Cat']

describe('mexxen score', () => {
  it('orders 31 < 32 < 41 < 65 < 100 < 200 < 600 < Mex', () => {
    const ordered = [score(3, 1), score(3, 2), score(4, 1), score(6, 5), score(1, 1), score(2, 2), score(6, 6), score(2, 1)]
    expect(ordered).toEqual([...ordered].sort((a, b) => a - b))
    expect(new Set(ordered).size).toBe(ordered.length)
  })

  it.each([
    [3, 6, 63],
    [6, 3, 63],
    [1, 2, MEX],
    [2, 1, MEX],
    [4, 4, 400],
  ])('score(%i,%i) = %i', (a, b, s) => expect(score(a, b)).toBe(s))

  it('labels', () => {
    expect(label(MEX)).toBe('MEXX!')
    expect(label(600)).toBe('600')
    expect(label(63)).toBe('63')
  })
})

describe('mexxen round', () => {
  it('first player stopping after 2 sets max 2 for others', () => {
    let s = play(init(P3), roll(3, 2), roll(4, 2), stop)
    expect(s.maxThrows).toBe(2)
    expect(s.turn).toBe(1)
    s = play(s, roll(3, 2), roll(3, 2))
    expect(s.turn).toBe(2) // turn ended automatically at 2 throws
    expect(reduce(s, stop)).toBe(s) // no throws yet for player 3
  })

  it('rejects a 3rd roll when max is 2', () => {
    const s = play(init(['A', 'B']), roll(3, 2), roll(4, 2), stop, roll(3, 2))
    // Player B has 1 throw; second roll ends the turn; a third roll is impossible
    const after = reduce(s, roll(5, 4))
    expect(after.phase).toBe('roundOver')
    expect(reduce(after, roll(6, 6))).toBe(after)
  })

  it('last throw counts, not the best', () => {
    const s = play(init(['A', 'B']), roll(6, 5), roll(3, 2), stop, roll(4, 1), roll(5, 1))
    expect(s.results[0].score).toBe(32)
    expect(s.outcome).toEqual({ losers: [0], sips: 2 })
  })

  it('first player Mex on throw 1 sets max 1', () => {
    const s = reduce(init(P3), roll(2, 1))
    expect(s.maxThrows).toBe(1)
    expect(s.turn).toBe(1)
  })

  it('ties for lowest: all tied lose', () => {
    const s = play(init(P3), roll(3, 2), stop, roll(2, 3), roll(6, 6))
    expect(s.outcome).toEqual({ losers: [0, 1], sips: 2 })
  })

  it('sips double per Mex in final results', () => {
    const one = play(init(P3), roll(3, 2), stop, roll(2, 1), roll(6, 6))
    expect(one.outcome!.sips).toBe(4)
    const two = play(init(P3), roll(2, 1), roll(1, 2), roll(4, 1))
    expect(two.outcome).toEqual({ losers: [2], sips: 8 })
  })

  it('all Mex: everyone loses, 2 x 2^n sips', () => {
    const s = play(init(P3), roll(2, 1), roll(2, 1), roll(1, 2))
    expect(s.outcome).toEqual({ losers: [0, 1, 2], sips: 16 })
  })

  it('next round starts with the first tied loser in seat order', () => {
    // starter 1: order 1,2,0. Seats 2 and 0 tie lowest.
    const s = play(init(P3, 1), roll(6, 6), stop, roll(3, 2), roll(3, 2))
    expect(s.outcome!.losers).toEqual([0, 2])
    const n = reduce(s, { type: 'nextRound' })
    expect(n.starter).toBe(0)
    expect(n.order).toEqual([0, 1, 2])
    expect(n.phase).toBe('turn')
    expect(n.maxThrows).toBe(3)
  })

  it('rejects stop with 0 throws, roll in roundOver, nextRound mid-round, bad dice', () => {
    const s0 = init(P3)
    expect(reduce(s0, stop)).toBe(s0)
    expect(reduce(s0, { type: 'nextRound' })).toBe(s0)
    expect(reduce(s0, roll(0, 7))).toBe(s0)
    const over = play(s0, roll(3, 2), stop, roll(3, 2), roll(3, 2))
    expect(over.phase).toBe('roundOver')
    expect(reduce(over, roll(4, 4))).toBe(over)
    expect(reduce(over, stop)).toBe(over)
  })

  it('a Mex by a later player ends their turn early; others still get the full max', () => {
    let s = play(init(P3), roll(3, 2), roll(4, 2), roll(5, 1))
    expect(s.maxThrows).toBe(3)
    s = reduce(s, roll(1, 2))
    expect(s.turn).toBe(2)
    expect(s.results[1].score).toBe(MEX)
    s = play(s, roll(3, 2), roll(4, 1))
    expect(s.turn).toBe(2) // third player can still throw a 3rd time
    s = reduce(s, roll(3, 2))
    expect(s.outcome).toEqual({ losers: [2], sips: 4 })
  })
})

describe('mexxen hold one die', () => {
  const hold = (index: 0 | 1): Action => ({ type: 'hold', index })

  it('a held die stays; only the other is rolled', () => {
    const s = play(init(P3), roll(3, 2), hold(1), roll(6, 4))
    expect(s.dice).toEqual([6, 2])
    expect(s.held).toBe(null) // choose again after every throw
  })

  it('holding the 2 of a 3-2 and rolling a 1 is Mex and ends the turn', () => {
    const s = play(init(P3), roll(3, 2), hold(1), roll(1, 5))
    expect(s.turn).toBe(1)
    expect(s.results[0].score).toBe(MEX)
  })

  it('only one die can be held; tapping it again releases it', () => {
    let s = play(init(P3), roll(3, 2), hold(0), hold(1))
    expect(s.held).toBe(1)
    s = reduce(s, hold(1))
    expect(s.held).toBe(null)
  })

  it('hold before the first throw is rejected', () => {
    const s = init(P3)
    expect(reduce(s, hold(0))).toBe(s)
  })

  it('a die can be left on the table only once per turn (41 keep 1, then 51: no keeping again)', () => {
    let s = play(init(P3), roll(4, 1), hold(1), roll(5, 6))
    expect(s.dice).toEqual([5, 1])
    expect(s.holdUsed).toEqual([false, true])
    expect(reduce(s, hold(1))).toBe(s)
    s = play(s, roll(6, 6))
    expect(s.results[0].dice).toEqual([6, 6]) // both dice roll on the last throw
  })

  it('the next player may hold again', () => {
    const s = play(init(P3), roll(4, 1), hold(1), roll(5, 6), stop, roll(3, 2), hold(1))
    expect(s.turn).toBe(1)
    expect(s.held).toBe(1)
  })
})

describe('mexxen rule options', () => {
  const std = (r: Partial<import('./rules').Rules> = {}) => init(P3, 0, null, { ...STANDARD, ...r })

  it('standard: 31 is a normal throw that counts, 1-1 makes no knight', () => {
    let s = play(std(), roll(3, 1))
    expect(s.events).toEqual([])
    expect(s.throwsThisTurn).toBe(1)
    s = reduce(s, stop)
    expect(s.turn).toBe(1)
    s = play(std(), roll(1, 1))
    expect(s.knight).toBeNull()
    expect(s.events).toEqual([])
  })

  it('keep: off rejects any hold, any allows a 5', () => {
    const off = play(std({ keep: 'off' }), roll(1, 5))
    expect(reduce(off, { type: 'hold', index: 0 })).toBe(off)
    const any = play(std({ keep: 'any' }), roll(1, 5))
    expect(reduce(any, { type: 'hold', index: 1 }).held).toBe(1)
  })

  it('base sips and MEXX! doubling are options', () => {
    const r = play(std({ baseSips: 3, mexDoubles: false }), roll(2, 1), roll(3, 2), roll(4, 1))
    expect(r.outcome).toEqual({ losers: [1], sips: 3 })
    expect(r.rules.baseSips).toBe(3)
    expect(reduce(r, { type: 'nextRound' }).rules.baseSips).toBe(3)
  })

  const hold = (index: 0 | 1): Action => ({ type: 'hold', index })

  it('each die can be kept once: 13 keep the 1, throw a 1, then keep that other 1 and reroll the first', () => {
    let s = play(init(P3), roll(1, 3), hold(0), roll(6, 1))
    expect(s.dice).toEqual([1, 1])
    expect(reduce(s, hold(0))).toBe(s) // the first 1 was already kept
    s = reduce(s, hold(1))
    expect(s.held).toBe(1)
    s = reduce(s, roll(2, 4))
    expect(s.results[0]).toMatchObject({ dice: [2, 1], score: MEX })
  })
})
