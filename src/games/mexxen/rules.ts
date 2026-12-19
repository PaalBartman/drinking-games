import type { RuleOption } from '../../shared/rules'
import type { Preset } from '../types'

export const MEX = 1000

/** 2-1 is Mex; doubles are d*100; otherwise high die first (6,3 = 63). */
export function score(a: number, b: number): number {
  const hi = Math.max(a, b)
  const lo = Math.min(a, b)
  if (hi === 2 && lo === 1) return MEX
  if (hi === lo) return hi * 100
  return hi * 10 + lo
}

export const label = (s: number): string => (s === MEX ? 'MEXX!' : String(s))

/** Things that happen on a single throw, shown right away. */
export type Event =
  | { kind: 'give'; seat: number } // threw 31: hand out a sip; the throw doesn't count
  | { kind: 'knightDrinks'; knight: number } // a double was thrown
  | { kind: 'newKnight'; seat: number } // 1-1 by someone who isn't the knight
  | { kind: 'allButKnight'; knight: number } // the knight threw 1-1 again

export const SIP = 1
export const BASE_SIPS = 2
export const GIVE = 31

export type Rules = {
  /** Sips for the lowest score. */
  baseSips: number
  /** Every MEXX! in the round doubles the loser's sips. */
  mexDoubles: boolean
  /** 31 hands out a sip and doesn't count as a throw. */
  give31: boolean
  /** 1-1 makes a knight, who drinks for every double. */
  knight: boolean
  /** Which die may be left on the table, once per turn. */
  keep: 'low' | 'any' | 'off'
}

/** Commonly played. */
export const STANDARD: Rules = { baseSips: 2, mexDoubles: true, give31: false, knight: false, keep: 'low' }
/** Bart's house rules. */
export const HOUSE: Rules = { baseSips: 2, mexDoubles: true, give31: true, knight: true, keep: 'low' }

export const OPTIONS: RuleOption[] = [
  { key: 'baseSips', kind: 'number', min: 1, max: 10, label: 'Sips for the lowest score' },
  { key: 'mexDoubles', kind: 'toggle', label: 'MEXX! doubles the sips', help: 'Each MEXX! in the round doubles them again' },
  { key: 'give31', kind: 'toggle', label: '31 hands out a sip', help: "The 31 doesn't count as a throw" },
  { key: 'knight', kind: 'toggle', label: 'Knight', help: '1-1 makes a knight, who drinks a sip for every double' },
  {
    key: 'keep',
    kind: 'choice',
    label: 'Leave a die on the table',
    help: 'Once per turn',
    choices: [
      { value: 'low', label: 'Only a 1 or 2' },
      { value: 'any', label: 'Any die' },
      { value: 'off', label: 'Not allowed' },
    ],
  },
]

/** Whether the die at this index may be left on the table now. */
export const canHold = (s: State, i: 0 | 1) =>
  s.phase === 'turn' && !!s.dice && !s.holdUsed[i] && s.rules.keep !== 'off' && (s.rules.keep === 'any' || s.dice[i] <= 2)

export type Result = { seat: number; dice: [number, number]; score: number }
export type Outcome = { losers: number[]; sips: number }

export type State = {
  players: string[]
  starter: number
  order: number[]
  turn: number
  throwsThisTurn: number
  maxThrows: number
  dice: [number, number] | null
  /** Index of the die left on the table for the next throw, if any. */
  held: 0 | 1 | null
  /** Seat of the knight (made by throwing 1-1); stays across rounds. */
  knight: number | null
  /** What the last throw set off. */
  events: Event[]
  /** Each die may be left on the table once per turn: [first die, second die]. */
  holdUsed: [boolean, boolean]
  results: Result[]
  phase: 'turn' | 'roundOver'
  outcome: Outcome | null
  rules: Rules
}

export type Action =
  | { type: 'roll'; dice: [number, number] }
  | { type: 'hold'; index: 0 | 1 }
  | { type: 'stop' }
  | { type: 'nextRound' }

export const FIRST_MAX = 3

export function init(players: string[], starter = 0, knight: number | null = null, rules: Rules = HOUSE): State {
  const n = players.length
  return {
    players,
    rules,
    starter,
    order: players.map((_, i) => (starter + i) % n),
    turn: 0,
    throwsThisTurn: 0,
    maxThrows: FIRST_MAX,
    dice: null,
    held: null,
    knight,
    events: [],
    holdUsed: [false, false],
    results: [],
    phase: 'turn',
    outcome: null,
  }
}

const isDie = (d: number) => Number.isInteger(d) && d >= 1 && d <= 6

function endTurn(s: State): State {
  const dice = s.dice!
  const results = [...s.results, { seat: s.order[s.turn], dice, score: score(dice[0], dice[1]) }]
  const maxThrows = s.turn === 0 ? s.throwsThisTurn : s.maxThrows
  const base = { ...s, results, maxThrows, throwsThisTurn: 0, dice: null, held: null, holdUsed: [false, false] as [boolean, boolean], turn: s.turn + 1 }
  if (base.turn < s.order.length) return base
  const low = Math.min(...results.map((r) => r.score))
  const losers = results.filter((r) => r.score === low).map((r) => r.seat).sort((a, b) => a - b)
  const mexes = results.filter((r) => r.score === MEX).length
  return { ...base, turn: s.turn, phase: 'roundOver', outcome: { losers, sips: s.rules.baseSips * (s.rules.mexDoubles ? 2 ** mexes : 1) } }
}

export function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'roll': {
      if (s.phase !== 'turn' || s.throwsThisTurn >= s.maxThrows) return s
      if (a.dice.length !== 2 || !a.dice.every(isDie)) return s
      // A held die stays on the table; only the other die is rolled.
      const dice: [number, number] =
        s.held === null || !s.dice ? a.dice : s.held === 0 ? [s.dice[0], a.dice[1]] : [a.dice[0], s.dice[1]]
      const seat = s.order[s.turn]
      const sc = score(dice[0], dice[1])
      const events: Event[] = []
      let knight = s.knight
      const give = sc === GIVE && s.rules.give31
      if (give) events.push({ kind: 'give', seat })
      if (s.rules.knight) {
        if (sc === 100 && knight === seat) events.push({ kind: 'allButKnight', knight: seat })
        else if (sc % 100 === 0 && sc < MEX && knight !== null) events.push({ kind: 'knightDrinks', knight })
        if (sc === 100 && knight !== seat) {
          knight = seat
          events.push({ kind: 'newKnight', seat })
        }
      }
      const holdUsed: [boolean, boolean] = [s.holdUsed[0] || s.held === 0, s.holdUsed[1] || s.held === 1]
      // 31 doesn't count as a throw: hand out a sip and throw again.
      if (give) return { ...s, dice, held: null, holdUsed, knight, events }
      const next = { ...s, dice, held: null, holdUsed, knight, events, throwsThisTurn: s.throwsThisTurn + 1 }
      const mex = sc === MEX
      return mex || next.throwsThisTurn >= s.maxThrows ? endTurn(next) : next
    }
    case 'hold':
      // One die at most; tapping the held die again lets it go.
      if ((a.index !== 0 && a.index !== 1) || !canHold(s, a.index)) return s
      return { ...s, held: s.held === a.index ? null : a.index }
    case 'stop':
      if (s.phase !== 'turn' || s.throwsThisTurn === 0 || !s.dice) return s
      if (s.rules.give31 && score(s.dice[0], s.dice[1]) === GIVE) return s // a 31 must be thrown over
      return endTurn(s)
    case 'nextRound':
      if (s.phase !== 'roundOver' || !s.outcome) return s
      return init(s.players, s.outcome.losers[0], s.knight, s.rules)
  }
}

export const PRESETS: Preset[] = [
  { id: 'standard', label: 'Standard', rules: STANDARD },
  { id: 'house', label: 'House rules', rules: HOUSE },
]
