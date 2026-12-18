import type { GameMeta } from '../types'
import { t } from './strings'

export const meta: GameMeta = { id: 'dertigen', title: t.title, tile: t.tile, order: 3 }
export { DertigenGame as Component } from './DertigenGame'
