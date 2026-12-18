import { describe, expect, it } from 'vitest'
import { games } from './registry'

const mods = import.meta.glob('./*/index.ts', { eager: true })

describe('registry', () => {
  it('every game has meta and Component, id equals folder name', () => {
    const entries = Object.entries(mods) as [string, (typeof games)[number]][]
    expect(entries.length).toBe(games.length)
    for (const [path, m] of entries) {
      expect(m.meta.title).toBeTruthy()
      expect(typeof m.Component).toBe('function')
      expect(path).toBe(`./${m.meta.id}/index.ts`)
    }
  })

  it('ids are unique and in order', () => {
    const ids = games.map((g) => g.meta.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['mexxen', 'fuck-the-dealer', 'dertigen'])
  })
})
