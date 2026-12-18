import { describe, expect, it } from 'vitest'
import { games } from '../games/registry'
import { changed, clean, loadRules, saveRules } from './rules'
import type { RuleOption } from './rules'

const OPTS: RuleOption[] = [
  { key: 'a', kind: 'toggle', label: 'A' },
  { key: 'n', kind: 'number', min: 1, max: 5, label: 'N' },
  { key: 'c', kind: 'choice', label: 'C', choices: [{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }] },
]
const STD = { a: false, n: 2, c: 'x' }
const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('rule sets', () => {
  it('clean keeps valid values and falls back to the standard for the rest', () => {
    expect(clean(OPTS, STD, { a: true, n: 9, c: 'z', extra: 1 })).toEqual({ a: true, n: 2, c: 'x' })
    expect(clean(OPTS, STD, 'junk')).toEqual(STD)
  })

  it('saves a changed set, forgets one equal to the standard, survives corrupt data', () => {
    const st = mem()
    expect(loadRules(st, 'g', OPTS, STD)).toBeNull()
    saveRules(st, 'g', OPTS, STD, { a: true, n: 3, c: 'y' })
    expect(loadRules(st, 'g', OPTS, STD)).toEqual({ a: true, n: 3, c: 'y' })
    saveRules(st, 'g', OPTS, STD, STD)
    expect(st.getItem('dg.rules.g')).toBeNull()
    st.setItem('dg.rules.g', '{not json')
    expect(loadRules(st, 'g', OPTS, STD)).toBeNull()
  })

  it('changed lists only the differing options', () => {
    expect(changed(OPTS, { a: true, n: 2, c: 'x' }, STD).map((o) => o.key)).toEqual(['a'])
  })

  it('every game folder offers options and presets, standard first and complete', () => {
    for (const g of games) {
      expect(g.presets[0].id).toBe('standard')
      for (const p of g.presets) expect(clean(g.options, g.presets[0].rules, p.rules)).toEqual(p.rules)
      expect(Object.keys(g.presets[0].rules).sort()).toEqual(g.options.map((o) => o.key).sort())
    }
  })
})
