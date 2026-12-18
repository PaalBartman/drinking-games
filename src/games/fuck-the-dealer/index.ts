import type { GameMeta } from '../types'
import { t } from './strings'

export const meta: GameMeta = { id: 'fuck-the-dealer', title: t.title, tile: t.tile, order: 2 }
export { FtdGame as Component } from './FtdGame'
