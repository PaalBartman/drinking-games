export const GOAL = 30
export const DICE = 6
/** Duiken: a total under this hands out (DIVE - total) × DIVE_FACTOR sips. */
export const DIVE = 10
export const DIVE_FACTOR = 10

export type Outcome =
  | { kind: 'under'; drinker: number; sips: number }
  | { kind: 'dive'; giver: number; sips: number }
  | { kind: 'exact' }
  | { kind: 'target'; drinker: number; sips: number; overshoot: number; collected: number }

export type State = {
  players: string[]
  turn: number
  phase: 'collect' | 'target' | 'result'
  rolled: number[]
  needsRoll: boolean
  keptValues: number[]
  target: number | null
  targetLeft: number
  collected: number
  outcome: Outcome | null
}

export type Action =
  | { type: 'roll'; dice: number[] }
  | { type: 'keep'; indices: number[] }
  | { type: 'next' }

export function init(players: string[], turn = 0): State {
  return {
    players,
    turn,
    phase: 'collect',
    rolled: [],
    needsRoll: true,
    keptValues: [],
    target: null,
    targetLeft: 0,
    collected: 0,
    outcome: null,
  }
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const isDie = (d: number) => Number.isInteger(d) && d >= 1 && d <= 6

/** How many dice the next roll must have. */
export const diceToRoll = (s: State) => (s.phase === 'target' ? s.targetLeft : DICE - s.keptValues.length)

function finishCollect(s: State): State {
  const total = sum(s.keptValues)
  if (total < DIVE)
    return { ...s, phase: 'result', outcome: { kind: 'dive', giver: s.turn, sips: (DIVE - total) * DIVE_FACTOR } }
  if (total < GOAL) return { ...s, phase: 'result', outcome: { kind: 'under', drinker: s.turn, sips: GOAL - total } }
  if (total === GOAL) return { ...s, phase: 'result', outcome: { kind: 'exact' } }
  return { ...s, phase: 'target', target: total - GOAL, targetLeft: DICE, collected: 0, needsRoll: true }
}

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'roll': {
      if (s.phase === 'result' || !s.needsRoll) return s
      if (a.dice.length !== diceToRoll(s) || !a.dice.every(isDie)) return s
      if (s.phase === 'collect') return { ...s, rolled: a.dice, needsRoll: false }
      const hits = a.dice.filter((d) => d === s.target).length
      const next = { ...s, rolled: a.dice, collected: s.collected + hits, targetLeft: s.targetLeft - hits }
      if (hits > 0 && next.targetLeft > 0) return next
      const drinker = (s.turn + 1) % s.players.length
      // The next player drinks the overshoot, plus every target die times the target.
      const target = s.target!
      const sips = target + next.collected * target
      return {
        ...next,
        needsRoll: false,
        phase: 'result',
        outcome: { kind: 'target', drinker, sips, overshoot: target, collected: next.collected },
      }
    }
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
      return init(s.players, (s.turn + 1) % s.players.length)
  }
}
