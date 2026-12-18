import type { ComponentType } from 'react'

/** gear: what the game puts on the table, shown on its tile (e.g. "2 dice"). */
export type GameMeta = { id: string; title: string; tile: string; gear: string; order?: number }
export type GameProps = { players: string[]; onExit: () => void }
export type GameModule = { meta: GameMeta; Component: ComponentType<GameProps> }
