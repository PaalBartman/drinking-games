/** The sip counter: one log for the whole night, across all games, saved on this phone. */
import { createContext, useContext } from 'react'

export type Drink = { name: string; sips: number }
/** Everything one throw, guess or hand-out made people drink. Undo takes back one entry. */
export type Entry = Drink[]

type KV = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'dg.sips'

const isDrink = (d: unknown): d is Drink => {
  const x = d as Drink | null
  return !!x && typeof x.name === 'string' && Number.isInteger(x.sips) && x.sips > 0
}

export function loadLog(storage: KV): Entry[] {
  try {
    const data: unknown = JSON.parse(storage.getItem(KEY) ?? '[]')
    return Array.isArray(data) && data.every((e) => Array.isArray(e) && e.every(isDrink)) ? data : []
  } catch {
    return []
  }
}

export const saveLog = (storage: KV, log: Entry[]) => storage.setItem(KEY, JSON.stringify(log))

/** Adds up sips per name and drops zeros, so one entry names everybody once. */
export function merge(drinks: Drink[]): Entry {
  const sum = new Map<string, number>()
  for (const d of drinks) sum.set(d.name, (sum.get(d.name) ?? 0) + d.sips)
  return [...sum].filter(([, sips]) => sips > 0).map(([name, sips]) => ({ name, sips }))
}

/** Players in seat order, then anyone who drank earlier tonight but isn't playing now. */
export function totals(players: string[], log: Entry[]): Drink[] {
  const drank = merge(log.flat())
  const sipsOf = (name: string) => drank.find((d) => d.name === name)?.sips ?? 0
  return [...players.map((name) => ({ name, sips: sipsOf(name) })), ...drank.filter((d) => !players.includes(d.name))]
}

/** Who drank least; nobody while everyone is level. */
export function luckiest(all: Drink[]): Drink[] {
  const min = Math.min(...all.map((d) => d.sips))
  const lucky = all.filter((d) => d.sips === min)
  return lucky.length === all.length ? [] : lucky
}

export type Sips = {
  log: Entry[]
  /** Call from the tap that made people drink, never while rendering: once per throw or guess. */
  record: (drinks: Drink[]) => void
  openTally: () => void
}
/** Null outside the app (a game rendered on its own): nothing is counted or shown. */
export const SipsContext = createContext<Sips | null>(null)
export const useSips = () => useContext(SipsContext)
