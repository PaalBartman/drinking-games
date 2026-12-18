import type { GameMeta } from '../types'
import { t } from './strings'

export const meta: GameMeta = { id: 'dertigen', title: t.title, tile: t.tile, gear: t.gear, order: 3 }
export { DertigenGame as Component } from './DertigenGame'
export { OPTIONS as options, PRESETS as presets } from './rules'
