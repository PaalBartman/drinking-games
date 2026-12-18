// One test per rule in the Mexxen handbook (Claude Doc "Mexxen handbook", 2026-12-18, with knight/31/2-sip rules).
import { describe, expect, it } from 'vitest'
import { MEX, init, label, reduce, score } from './rules'
import type { Action, State } from './rules'
import { GIVE } from './rules'

const roll = (a: number, b: number): Action => ({ type: 'roll', dice: [a, b] })
const hold = (index: 0 | 1): Action => ({ type: 'hold', index })
const stop: Action = { type: 'stop' }
const next: Action = { type: 'nextRound' }
const play = (s: State, ...actions: Action[]) => actions.reduce(reduce, s)
const ABC = ['Ann', 'Bob', 'Cat']

describe('handbook: reading a throw', () => {
  it('highest die first: 6-3 and 3-6 are both 63', () => {
    expect(score(6, 3)).toBe(63)
    expect(score(3, 6)).toBe(63)
  })
  it('doubles are 100 times the die', () => {
    for (let d = 1; d <= 6; d++) expect(score(d, d)).toBe(d * 100)
  })
  it('2 and 1 is MEXX!', () => {
    expect(score(2, 1)).toBe(MEX)
    expect(label(score(1, 2))).toBe('MEXX!')
  })
  it('full order 31 < 32 < 41 < … < 65 < 100 < … < 600 < MEXX!, 31 is the worst', () => {
    const all: number[] = []
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) all.push(score(a, b))
    const ordered = [31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65, 100, 200, 300, 400, 500, 600, MEX]
    expect([...new Set(all)].sort((x, y) => x - y)).toEqual(ordered)
  })
})

describe('handbook: a round', () => {
  it('1. first player throws up to 3 times', () => {
    const s = play(init(ABC), roll(6, 5), roll(6, 4), roll(5, 3))
    expect(s.turn).toBe(1)
    expect(s.results[0].score).toBe(53)
  })
  it('1. first player may stop after any throw', () => {
    const s = play(init(ABC), roll(6, 5), stop)
    expect(s.turn).toBe(1)
  })
  it('2. stop after 1 throw and everyone else gets only 1', () => {
    const s = play(init(ABC), roll(5, 3), stop, roll(3, 2))
    expect(s.turn).toBe(2) // Bob's single throw ended his turn
    expect(reduce(s, stop)).toBe(s) // Cat can't stop before throwing
  })
  it('3. only your last throw counts (65 then 32 is 32)', () => {
    const s = play(init(ABC), roll(6, 5), roll(3, 2), stop)
    expect(s.results[0].score).toBe(32)
  })
  it('4. everyone else throws in seat order, up to the max', () => {
    const s = play(init(ABC), roll(4, 2), roll(4, 3), stop, roll(6, 1), roll(6, 2))
    expect(s.results.map((r) => r.seat)).toEqual([0, 1])
    expect(s.turn).toBe(2)
  })
  it('5. MEXX! ends your turn at once', () => {
    const s = play(init(ABC), roll(2, 1))
    expect(s.turn).toBe(1)
    expect(s.maxThrows).toBe(1)
  })
  it('6. after everyone, the lowest throw drinks', () => {
    const s = play(init(ABC), roll(6, 4), stop, roll(3, 2), roll(5, 1))
    expect(s.phase).toBe('roundOver')
    expect(s.outcome).toEqual({ losers: [1], sips: 2 })
  })
})

describe('handbook: leaving a die on the table', () => {
  it('a kept die stays, only the other rolls', () => {
    const s = play(init(ABC), roll(4, 1), hold(1), roll(5, 6))
    expect(s.dice).toEqual([5, 1])
  })
  it('once per turn: 41, keep the 1, 51: the 1 cannot be kept again', () => {
    const s = play(init(ABC), roll(4, 1), hold(1), roll(5, 6))
    expect(reduce(s, hold(1))).toBe(s)
    expect(reduce(s, hold(0))).toBe(s)
  })
  it('tap the kept die again to change your mind', () => {
    const s = play(init(ABC), roll(4, 1), hold(1), hold(1), roll(6, 6))
    expect(s.dice).toEqual([6, 6])
  })
  it('the next player can keep a die again', () => {
    const s = play(init(ABC), roll(4, 1), hold(1), roll(5, 6), stop, roll(4, 1), hold(1))
    expect(s.held).toBe(1)
  })
})

describe('handbook: who drinks', () => {
  it('lowest drinks 2 sips', () => {
    const s = play(init(ABC), roll(6, 4), stop, roll(5, 3), roll(4, 2))
    expect(s.outcome).toEqual({ losers: [2], sips: 2 })
  })
  it('one MEXX! makes 4, two make 8, three make 16', () => {
    const one = play(init(ABC), roll(2, 1), roll(4, 3), roll(5, 3))
    expect(one.outcome!.sips).toBe(4)
    const two = play(init(ABC), roll(2, 1), roll(1, 2), roll(5, 3))
    expect(two.outcome!.sips).toBe(8)
    const three = play(init(['A', 'B', 'C', 'D']), roll(2, 1), roll(2, 1), roll(1, 2), roll(3, 2))
    expect(three.outcome).toEqual({ losers: [3], sips: 16 })
  })
  it('only MEXX! as a final score counts (MEXX! ends the turn, so it is always final)', () => {
    const s = play(init(ABC), roll(2, 1))
    expect(reduce(s, roll(3, 2)).results[1].seat).toBe(1) // the next throw is Bob's, not Ann's
  })
  it('a tie for lowest: everyone on that score drinks', () => {
    const s = play(init(ABC), roll(6, 4), stop, roll(4, 2), roll(2, 4))
    expect(s.outcome).toEqual({ losers: [1, 2], sips: 2 })
  })
  it('everyone throws MEXX!: everyone drinks', () => {
    const s = play(init(ABC), roll(2, 1), roll(2, 1), roll(2, 1))
    expect(s.outcome).toEqual({ losers: [0, 1, 2], sips: 16 })
  })
})

describe('handbook: the next round', () => {
  it('the loser starts the next round', () => {
    const s = play(init(ABC), roll(6, 4), stop, roll(3, 2), roll(5, 2), next)
    expect(s.order[0]).toBe(1)
  })
  it('with a tie, the tied player who sits first at the table starts', () => {
    // Bob starts this round; Cat and Ann tie lowest. Ann (seat 0) sits first.
    const s = play(init(ABC, 1), roll(6, 4), stop, roll(3, 2), roll(3, 2), next)
    expect(s.order[0]).toBe(0)
  })
})

describe('handbook: quick examples', () => {
  it('Ann 53 stops (max 1), Bob 32, Cat 64: Bob drinks 2', () => {
    const s = play(init(ABC), roll(5, 3), stop, roll(3, 2), roll(6, 4))
    expect(s.outcome).toEqual({ losers: [1], sips: 2 })
  })
  it('Ann 41, keeps the 1, rolls 2: MEXX!; Bob 42, Cat 42: both drink 4', () => {
    let s = play(init(ABC), roll(4, 1), hold(1), roll(2, 6))
    expect(s.results[0].score).toBe(MEX)
    expect(s.maxThrows).toBe(2)
    s = play(s, roll(4, 2), stop, roll(2, 4), stop)
    expect(s.outcome).toEqual({ losers: [1, 2], sips: 4 })
  })
})

describe('handbook: 31, hand out a sip', () => {
  it('31 means: give a sip to another player', () => {
    const s = play(init(ABC), roll(3, 1))
    expect(score(3, 1)).toBe(GIVE)
    expect(s.events).toEqual([{ kind: 'give', seat: 0 }])
  })
  it('a 31 does not count as a throw: you throw again', () => {
    let s = play(init(ABC), roll(6, 5), roll(3, 1))
    expect(s.throwsThisTurn).toBe(1)
    s = play(s, roll(1, 3), roll(4, 2), roll(5, 2))
    expect(s.results[0].score).toBe(52) // 3 counted throws, two 31s free
  })
  it('a 31 cannot be your score: stopping on it is refused', () => {
    const s = play(init(ABC), roll(6, 5), roll(3, 1))
    expect(reduce(s, stop)).toBe(s)
  })
  it('a 31 does not change the max for others', () => {
    const s = play(init(ABC), roll(3, 1), roll(6, 4), stop)
    expect(s.maxThrows).toBe(1)
  })
})

describe('handbook: the knight', () => {
  it('throwing 1-1 makes you the knight', () => {
    const s = play(init(ABC), roll(1, 1))
    expect(s.knight).toBe(0)
    expect(s.events).toEqual([{ kind: 'newKnight', seat: 0 }])
  })
  it('every double makes the knight drink', () => {
    const s = play(init(ABC), roll(1, 1), stop, roll(4, 4))
    expect(s.events).toEqual([{ kind: 'knightDrinks', knight: 0 }])
  })
  it('the knight drinks for their own doubles too', () => {
    const s = play(init(ABC), roll(1, 1), roll(5, 5))
    expect(s.events).toEqual([{ kind: 'knightDrinks', knight: 0 }])
  })
  it('1-1 by another player: the old knight drinks and the title moves', () => {
    const s = play(init(ABC), roll(1, 1), stop, roll(1, 1))
    expect(s.knight).toBe(1)
    expect(s.events).toEqual([
      { kind: 'knightDrinks', knight: 0 },
      { kind: 'newKnight', seat: 1 },
    ])
  })
  it('the knight throws 1-1 again: everybody except the knight drinks', () => {
    const s = play(init(ABC), roll(1, 1), roll(1, 1))
    expect(s.knight).toBe(0)
    expect(s.events).toEqual([{ kind: 'allButKnight', knight: 0 }])
  })
  it('no knight yet: a double sets nothing off', () => {
    const s = play(init(ABC), roll(4, 4))
    expect(s.events).toEqual([])
  })
  it('the knight stays knight in the next round', () => {
    const s = play(init(ABC), roll(1, 1), stop, roll(6, 5), roll(4, 2), next)
    expect(s.knight).toBe(0)
  })

  it('only a 1 or a 2 can be left on the table', () => {
    const s = play(init(ABC), roll(6, 4))
    expect(reduce(s, hold(0))).toBe(s)
    expect(reduce(s, hold(1))).toBe(s)
    expect(play(init(ABC), roll(5, 2), hold(1)).held).toBe(1)
  })
})
