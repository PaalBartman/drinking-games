import type { GameModule } from './types'

const mods = import.meta.glob<GameModule>('./*/index.ts', { eager: true })

export const games: GameModule[] = Object.values(mods).sort(
  (a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99) || a.meta.title.localeCompare(b.meta.title),
)

export const findGame = (id: string) => games.find((g) => g.meta.id === id)
