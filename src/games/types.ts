import type { ComponentType } from 'react'

export type GameMeta = { id: string; title: string; tile: string; order?: number }
export type GameProps = { players: string[]; onExit: () => void }
export type GameModule = { meta: GameMeta; Component: ComponentType<GameProps> }
