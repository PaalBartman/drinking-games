import type { RuleOption } from '../../shared/rules'
import type { Preset } from '../types'

export const GOAL = 30
export const DICE = 6
/** Duiken: a total under this hands out (DIVE - total) × DIVE_FACTOR sips. */
export const DIVE = 10
export const DIVE_FACTOR = 10

export type Rules = {
  /** Under 10: hand out (10 - total) x 10 sips. */
  duiken: boolean
  /** Exactly 10 is free, like 30. */
  tenFree: boolean
  /** Saving all six moves the target up by one. */
  powerUp: boolean
  /** The thrower may stop the hunt at any moment. */
  stop: boolean
}

/** Commonly played: none of the extras. */
export const STANDARD: Rules = { duiken: false, tenFree: false, powerUp: false, stop: false }
/** Bart's house rules: every extra on. */
export const HOUSE: Rules = { duiken: true, tenFree: true, powerUp: true, stop: true }

export const OPTIONS: RuleOption[] = [
  { key: 'duiken', kind: 'toggle', label: 'Duiken', help: 'Under 10 hands out (10 − total) × 10 sips' },
  { key: 'tenFree', kind: 'toggle', label: 'Exactly 10 is free', help: 'Like 30, nobody drinks' },
  { key: 'powerUp', kind: 'toggle', label: 'Power-up', help: 'Save all six and go on with the next number' },
  { key: 'stop', kind: 'toggle', label: 'Stop button', help: 'The thrower may end the target hunt at any moment' },
]

export type Outcome =
  | { kind: 'under'; drinker: number; sips: number }
  | { kind: 'dive'; giver: number; sips: number }
  | { kind: 'exact' }
  | { kind: 'target'; drinker: number; sips: number; overshoot: number; collected: number; collectedValues: number[] }

export type State = {
  players: string[]
  turn: number
  phase: 'collect' | 'target' | 'result'
  rolled: number[]
  needsRoll: boolean
  keptValues: number[]
  target: number | null
  overshoot: number
  targetLeft: number
  collected: number
  /** Every saved target die, by value (a power-up moves on to the next number). */
  collectedValues: number[]
  /** The last throw saved all six dice, so the target went up by one. */
  poweredUp: boolean
  outcome: Outcome | null
  rules: Rules
  /** The last die, thrown on its own and set aside automatically. */
  lastDie: number | null
}

export type Action =
  | { type: 'roll'; dice: number[] }
  | { type: 'keep'; indices: number[] }
  | { type: 'stop' }
  | { type: 'next' }

export function init(players: string[], turn = 0, rules: Rules = HOUSE): State {
  return {
    players,
    rules,
    lastDie: null,
    turn,
    phase: 'collect',
    rolled: [],
    needsRoll: true,
    keptValues: [],
    target: null,
    overshoot: 0,
    targetLeft: 0,
    collected: 0,
    collectedValues: [],
    poweredUp: false,
    outcome: null,
  }
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const isDie = (d: number) => Number.isInteger(d) && d >= 1 && d <= 6

/** How many dice the next roll must have. */
export const diceToRoll = (s: State) => (s.phase === 'target' ? s.targetLeft : DICE - s.keptValues.length)

function finishCollect(s: State): State {
  const total = sum(s.keptValues)
  if (total < DIVE && s.rules.duiken)
    return { ...s, phase: 'result', outcome: { kind: 'dive', giver: s.turn, sips: (DIVE - total) * DIVE_FACTOR } }
  if (total === DIVE && s.rules.tenFree) return { ...s, phase: 'result', outcome: { kind: 'exact' } }
  if (total < GOAL) return { ...s, phase: 'result', outcome: { kind: 'under', drinker: s.turn, sips: GOAL - total } }
  if (total === GOAL) return { ...s, phase: 'result', outcome: { kind: 'exact' } }
  return { ...s, phase: 'target', target: total - GOAL, overshoot: total - GOAL, targetLeft: DICE, collected: 0, collectedValues: [], needsRoll: true }
}

/** The next player drinks the numbers on every saved target die (nothing saved: nobody drinks). */
function endHunt(s: State): State {
  return {
    ...s,
    needsRoll: false,
    phase: 'result',
    poweredUp: false,
    outcome: {
      kind: 'target',
      drinker: (s.turn + 1) % s.players.length,
      sips: sum(s.collectedValues),
      overshoot: s.overshoot,
      collected: s.collected,
      collectedValues: s.collectedValues,
    },
  }
}

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'roll': {
      if (s.phase === 'result' || !s.needsRoll) return s
      if (a.dice.length !== diceToRoll(s) || !a.dice.every(isDie)) return s
      if (s.phase === 'collect') {
        // The last die has no choice left: it is set aside at once and the total shows.
        if (a.dice.length === 1) return finishCollect({ ...s, rolled: [], lastDie: a.dice[0], keptValues: [...s.keptValues, a.dice[0]], needsRoll: false })
        return { ...s, rolled: a.dice, needsRoll: false }
      }
      const target = s.target!
      const hits = a.dice.filter((d) => d === target).length
      const next = {
        ...s,
        rolled: a.dice,
        poweredUp: false,
        collected: s.collected + hits,
        collectedValues: [...s.collectedValues, ...Array<number>(hits).fill(target)],
        targetLeft: s.targetLeft - hits,
      }
      if (hits > 0 && next.targetLeft > 0) return next
      // Power-up: all six saved, so go on saving the next number up with all six dice.
      if (next.targetLeft === 0 && target < 6 && s.rules.powerUp) return { ...next, target: target + 1, targetLeft: DICE, poweredUp: true }
      return endHunt(next)
    }
    case 'stop':
      // The thrower may end the hunt at any moment, even before the first target throw.
      if (s.phase !== 'target' || !s.rules.stop) return s
      return endHunt(s)
    case 'keep': {
      if (s.phase !== 'collect' || s.needsRoll) return s
      const idx = a.indices
      if (idx.length === 0 || new Set(idx).size !== idx.length) return s
      if (!idx.every((i) => Number.isInteger(i) && i >= 0 && i < s.rolled.length)) return s
      const keptValues = [...s.keptValues, ...idx.map((i) => s.rolled[i])]
      const next = { ...s, keptValues, rolled: [], needsRoll: true }
      return keptValues.length === DICE ? finishCollect(next) : next
    }
    case 'next':
      if (s.phase !== 'result') return s
      return init(s.players, (s.turn + 1) % s.players.length, s.rules)
  }
}

export const PRESETS: Preset[] = [
  { id: 'standard', label: 'Standard', rules: STANDARD },
  { id: 'house', label: 'House rules', rules: HOUSE },
]
