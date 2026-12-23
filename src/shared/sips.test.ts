import { describe, expect, it } from 'vitest'
import { loadLog, luckiest, merge, saveLog, totals } from './sips'

const store = (raw: string | null = null) => {
  let v = raw
  return { getItem: () => v, setItem: (_: string, x: string) => void (v = x) }
}

describe('sip counter', () => {
  it('merges one throw per name and drops zeros', () => {
    expect(merge([{ name: 'Ann', sips: 1 }, { name: 'Bob', sips: 0 }, { name: 'Ann', sips: 2 }])).toEqual([{ name: 'Ann', sips: 3 }])
  })

  it('totals keep seat order; someone who left the table still counts', () => {
    const log = [[{ name: 'Cat', sips: 4 }], [{ name: 'Ann', sips: 2 }, { name: 'Cat', sips: 1 }]]
    expect(totals(['Bob', 'Ann'], log)).toEqual([{ name: 'Bob', sips: 0 }, { name: 'Ann', sips: 2 }, { name: 'Cat', sips: 5 }])
  })

  it('names the luckiest, ties included, and nobody while all are level', () => {
    const [a, b, c] = [{ name: 'Ann', sips: 1 }, { name: 'Bob', sips: 1 }, { name: 'Cat', sips: 5 }]
    expect(luckiest([a, b, c])).toEqual([a, b])
    expect(luckiest([a, b])).toEqual([])
    expect(luckiest([])).toEqual([])
  })

  it('survives a reload; broken data starts at zero', () => {
    const st = store()
    saveLog(st, [[{ name: 'Ann', sips: 2 }]])
    expect(loadLog(st)).toEqual([[{ name: 'Ann', sips: 2 }]])
    for (const bad of ['{', '{}', '[1]', '[[{"name":"Ann","sips":"2"}]]', '[[null]]']) expect(loadLog(store(bad))).toEqual([])
  })
})
