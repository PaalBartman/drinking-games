import { describe, expect, it } from 'vitest'
import { MAX_PLAYERS, addPlayer, loadPlayers, movePlayer, removePlayer, savePlayers } from './players'

const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('players', () => {
  it('adds trimmed names', () => {
    expect(addPlayer([], '  Bart ')).toEqual(['Bart'])
  })

  it('rejects empty, duplicate (case-insensitive) and over max', () => {
    const list = ['Bart']
    expect(addPlayer(list, '   ')).toBe(list)
    expect(addPlayer(list, 'bart')).toBe(list)
    const full = Array.from({ length: MAX_PLAYERS }, (_, i) => `P${i}`)
    expect(addPlayer(full, 'New')).toBe(full)
  })

  it('removes by index', () => {
    expect(removePlayer(['a', 'b', 'c'], 1)).toEqual(['a', 'c'])
  })

  it('moves up and down, ignores out-of-range moves', () => {
    const l = ['a', 'b', 'c']
    expect(movePlayer(l, 1, -1)).toEqual(['b', 'a', 'c'])
    expect(movePlayer(l, 1, 1)).toEqual(['a', 'c', 'b'])
    expect(movePlayer(l, 0, -1)).toBe(l)
    expect(movePlayer(l, 2, 1)).toBe(l)
  })

  it('round-trips through storage', () => {
    const s = mem()
    savePlayers(s, ['a', 'b'])
    expect(loadPlayers(s)).toEqual(['a', 'b'])
  })

  it('returns [] for missing or corrupt storage', () => {
    const s = mem()
    expect(loadPlayers(s)).toEqual([])
    s.setItem('dg.players', '{nope')
    expect(loadPlayers(s)).toEqual([])
    s.setItem('dg.players', '[1,2]')
    expect(loadPlayers(s)).toEqual([])
    s.setItem('dg.players', '{"a":1}')
    expect(loadPlayers(s)).toEqual([])
  })

  it('drops blank and duplicate names from tampered storage', () => {
    const s = mem()
    s.setItem('dg.players', '["Ann", "ann", "", "  ", "Bob"]')
    expect(loadPlayers(s)).toEqual(['Ann', 'Bob'])
  })
})
