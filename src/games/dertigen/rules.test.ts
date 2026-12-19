import { describe, expect, it } from 'vitest'
import { STANDARD, init, reduce } from './rules'
import type { Action, State } from './rules'

const roll = (...dice: number[]): Action => ({ type: 'roll', dice })
const keep = (...indices: number[]): Action => ({ type: 'keep', indices })
const play = (s: State, ...actions: Action[]) => actions.reduce(reduce, s)
const P3 = ['Ann', 'Bob', 'Cat']
const all = keep(0, 1, 2, 3, 4, 5)

describe('dertigen', () => {
  it('rejects keeping zero dice, duplicates and bad indices', () => {
    const s = reduce(init(P3), roll(1, 2, 3, 4, 5, 6))
    expect(reduce(s, keep())).toBe(s)
    expect(reduce(s, keep(0, 0))).toBe(s)
    expect(reduce(s, keep(6))).toBe(s)
  })

  it('rejects wrong-length rolls and rolling when not needed', () => {
    const s0 = init(P3)
    expect(reduce(s0, roll(1, 2, 3))).toBe(s0)
    expect(reduce(s0, roll(1, 2, 3, 4, 5, 7))).toBe(s0)
    expect(reduce(s0, keep(0))).toBe(s0)
    const s1 = reduce(s0, roll(1, 2, 3, 4, 5, 6))
    expect(reduce(s1, roll(1, 2, 3, 4, 5, 6))).toBe(s1)
    const s2 = reduce(s1, keep(0, 1))
    expect(reduce(s2, roll(1, 2, 3, 4, 5, 6))).toBe(s2)
    expect(reduce(s2, roll(1, 2, 3, 4)).rolled).toHaveLength(4)
  })

  it('sum 25: thrower drinks 5', () => {
    const s = play(init(P3), roll(5, 5, 5, 5, 4, 1), all)
    expect(s.outcome).toEqual({ kind: 'under', drinker: 0, sips: 5 })
  })

  it('Duiken: under 10 hands out (10 - total) x 10 sips', () => {
    expect(play(init(P3), roll(1, 1, 1, 1, 1, 4), all).outcome).toEqual({ kind: 'dive', giver: 0, sips: 10 })
    expect(play(init(P3), roll(1, 1, 1, 1, 2, 2), all).outcome).toEqual({ kind: 'dive', giver: 0, sips: 20 })
    expect(play(init(P3), roll(1, 1, 1, 1, 1, 1), all).outcome).toEqual({ kind: 'dive', giver: 0, sips: 40 })
  })

  it('exactly 10: nobody drinks, like 30', () => {
    const s = play(init(P3), roll(1, 1, 1, 1, 1, 5), all)
    expect(s.outcome).toEqual({ kind: 'exact' })
  })

  it('11 is a normal short total: thrower drinks 19', () => {
    const s = play(init(P3), roll(1, 1, 1, 1, 1, 6), all)
    expect(s.outcome).toEqual({ kind: 'under', drinker: 0, sips: 19 })
  })

  it('exactly 30: nobody drinks', () => {
    const s = play(init(P3), roll(5, 5, 5, 5, 5, 5), all)
    expect(s.outcome).toEqual({ kind: 'exact' })
  })

  it('33: target 3, hits accumulate until a miss; next player drinks 3 x 3', () => {
    let s = play(init(P3), roll(6, 6, 6, 5, 5, 5), all)
    expect(s.phase).toBe('target')
    expect(s.target).toBe(3)
    s = reduce(s, roll(3, 3, 1, 2, 4, 5))
    expect(s.collected).toBe(2)
    expect(s.targetLeft).toBe(4)
    expect(reduce(s, roll(3, 3, 3, 3, 3, 3))).toBe(s) // must roll 4
    s = play(s, roll(3, 1, 1, 1), roll(1, 1, 1))
    expect(s.outcome).toEqual({ kind: 'target', drinker: 1, sips: 9, overshoot: 3, collected: 3, collectedValues: [3, 3, 3] })
  })

  it('first target roll with 0 hits: nobody drinks', () => {
    const s = play(init(P3), roll(6, 6, 6, 6, 6, 6), all, roll(1, 2, 3, 4, 5, 5))
    expect(s.target).toBe(6)
    expect(s.outcome).toEqual({ kind: 'target', drinker: 1, sips: 0, overshoot: 6, collected: 0, collectedValues: [] })
  })

  it('power-up: six 1s saved, then go on saving 2s; next player drinks 6 x 1 + 2 x 2', () => {
    let s = play(init(P3), roll(6, 6, 6, 6, 6, 1), all, roll(1, 1, 1, 1, 1, 1))
    expect(s.phase).toBe('target')
    expect(s.poweredUp).toBe(true)
    expect(s.target).toBe(2)
    expect(s.targetLeft).toBe(6)
    s = reduce(s, roll(2, 2, 3, 4, 5, 6))
    expect(s.poweredUp).toBe(false)
    s = reduce(s, roll(1, 3, 4, 5))
    expect(s.outcome).toEqual({
      kind: 'target', drinker: 1, sips: 10, overshoot: 1, collected: 8, collectedValues: [1, 1, 1, 1, 1, 1, 2, 2],
    })
  })

  it('power-up stops at 6: six 6s saved ends the hunt', () => {
    const s = play(init(P3), roll(6, 6, 6, 6, 6, 6), all, roll(6, 6, 6, 6, 6, 6))
    expect(s.outcome).toMatchObject({ kind: 'target', sips: 36, collected: 6 })
  })

  it('stop: the thrower ends the hunt by choice at any moment', () => {
    let s = play(init(P3), roll(6, 6, 6, 6, 5, 5), all)
    expect(reduce(s, { type: 'stop' }).outcome).toMatchObject({ sips: 0, collected: 0 })
    s = reduce(s, roll(4, 4, 1, 2, 3, 5))
    expect(s.phase).toBe('target')
    s = reduce(s, { type: 'stop' })
    expect(s.outcome).toEqual({ kind: 'target', drinker: 1, sips: 8, overshoot: 4, collected: 2, collectedValues: [4, 4] })
    expect(reduce(s, { type: 'stop' })).toBe(s)
  })

  it('drinker and turn wrap around', () => {
    let s = init(P3, 2)
    s = play(s, roll(6, 6, 6, 6, 6, 1), all, roll(2, 3, 3, 3, 3, 3))
    expect(s.outcome).toMatchObject({ drinker: 0 })
    s = reduce(s, { type: 'next' })
    expect(s.turn).toBe(0)
    expect(s.phase).toBe('collect')
  })

  it('six single-die keeps work', () => {
    let s = init(P3)
    for (let n = 6; n >= 1; n--) s = play(s, roll(...Array(n).fill(5)), keep(0))
    expect(s.keptValues).toEqual([5, 5, 5, 5, 5, 5])
    expect(s.outcome).toEqual({ kind: 'exact' })
  })

  it('rejects keep in target phase and roll/keep after the result', () => {
    const t = play(init(P3), roll(6, 6, 6, 6, 6, 4), all)
    expect(t.phase).toBe('target')
    expect(reduce(t, keep(0))).toBe(t)
    const r = reduce(t, roll(1, 2, 3, 5, 6, 6))
    expect(r.outcome).toMatchObject({ kind: 'target', drinker: 1, sips: 0, collected: 0 })
    expect(reduce(r, roll(4))).toBe(r)
    expect(reduce(r, keep(0))).toBe(r)
  })

  it('sum 31: target 1; collected dice add up over several throws, all six = power-up to 2s', () => {
    let s = play(init(['A', 'B']), roll(6, 6, 6, 6, 6, 1), all)
    s = play(s, roll(1, 1, 2, 3, 4, 5), roll(1, 1, 1, 6))
    expect(s.phase).toBe('target')
    expect(s.collected).toBe(5)
    s = reduce(s, roll(1))
    expect(s.target).toBe(2)
    s = reduce(s, roll(1, 1, 1, 1, 1, 1))
    expect(s.outcome).toMatchObject({ kind: 'target', drinker: 1, sips: 6, collected: 6 })
  })
})

describe('dertigen rule options (standard = no extras)', () => {
  const std = () => init(P3, 0, STANDARD)

  it('no Duiken: 8 drinks 22; exactly 10 drinks 20', () => {
    expect(play(std(), roll(1, 1, 1, 1, 2, 2), all).outcome).toEqual({ kind: 'under', drinker: 0, sips: 22 })
    expect(play(std(), roll(1, 1, 1, 1, 1, 5), all).outcome).toEqual({ kind: 'under', drinker: 0, sips: 20 })
  })

  it('no power-up: six 4s saved ends the hunt; no stop button', () => {
    const t = play(std(), roll(6, 6, 6, 6, 6, 4), all)
    expect(reduce(t, { type: 'stop' })).toBe(t)
    const r = reduce(t, roll(4, 4, 4, 4, 4, 4))
    expect(r.outcome).toMatchObject({ kind: 'target', sips: 24, collected: 6 })
    expect(reduce(r, { type: 'next' }).rules).toBe(STANDARD)
  })

  it('the last die is set aside automatically and the total shows', () => {
    let s = play(init(P3), roll(5, 5, 5, 5, 5, 1), keep(0, 1, 2, 3, 4))
    expect(s.needsRoll).toBe(true)
    s = reduce(s, roll(5))
    expect(s.keptValues).toEqual([5, 5, 5, 5, 5, 5])
    expect(s.lastDie).toBe(5)
    expect(s.outcome).toEqual({ kind: 'exact' })
  })
})
