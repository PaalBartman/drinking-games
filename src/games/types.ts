import type { ComponentType } from 'react'
import type { RuleOption, RuleSet } from '../shared/rules'

/** gear: what the game puts on the table, shown on its tile (e.g. "2 dice"). */
export type GameMeta = { id: string; title: string; tile: string; gear: string; order?: number }
/** rules: the rule set picked before the game; a game falls back to its house rules when left out. */
export type GameProps = { players: string[]; onExit: () => void; rules?: RuleSet }
/** A named rule set. A game's first preset is its standard: the commonly played rules. */
export type Preset = { id: string; label: string; rules: RuleSet }
/**
 * Every game folder's index.ts exports these. See src/games/RULES.md.
 * options: what a player can change; presets: ready-made sets, standard first.
 */
export type GameModule = { meta: GameMeta; Component: ComponentType<GameProps>; options: RuleOption[]; presets: Preset[] }
