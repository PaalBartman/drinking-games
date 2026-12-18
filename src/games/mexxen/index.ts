import type { GameMeta } from '../types'
import { t } from './strings'

export const meta: GameMeta = { id: 'mexxen', title: t.title, tile: t.tile, gear: t.gear, order: 1 }
export { MexxenGame as Component } from './MexxenGame'
export { OPTIONS as options, PRESETS as presets } from './rules'
