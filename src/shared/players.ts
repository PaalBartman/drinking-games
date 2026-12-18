export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 12
const KEY = 'dg.players'

/** Returns the same list when the name is empty, a duplicate, or the list is full. */
export function addPlayer(list: string[], name: string): string[] {
  const n = name.trim()
  if (!n || list.length >= MAX_PLAYERS) return list
  if (list.some((p) => p.toLowerCase() === n.toLowerCase())) return list
  return [...list, n]
}

export const removePlayer = (list: string[], i: number): string[] =>
  list.filter((_, j) => j !== i)

export function movePlayer(list: string[], i: number, dir: -1 | 1): string[] {
  const j = i + dir
  if (i < 0 || i >= list.length || j < 0 || j >= list.length) return list
  const out = list.slice()
  ;[out[i], out[j]] = [out[j], out[i]]
  return out
}

type KV = Pick<Storage, 'getItem' | 'setItem'>

export function loadPlayers(storage: KV): string[] {
  try {
    const data: unknown = JSON.parse(storage.getItem(KEY) ?? '[]')
    if (!Array.isArray(data) || !data.every((p) => typeof p === 'string')) return []
    return data.reduce<string[]>(addPlayer, [])
  } catch {
    return []
  }
}

export function savePlayers(storage: KV, list: string[]): void {
  storage.setItem(KEY, JSON.stringify(list))
}
