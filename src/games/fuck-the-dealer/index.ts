import type { GameMeta } from '../types'
import { t } from './strings'

export const meta: GameMeta = { id: 'fuck-the-dealer', title: t.title, tile: t.tile, gear: t.gear, order: 2 }
export { FtdGame as Component } from './FtdGame'
export { OPTIONS as options, PRESETS as presets } from './rules'
