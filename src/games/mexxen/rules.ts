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
  /** A die may be left on the table only once per turn. */
  holdUsed: boolean
  results: Result[]
  phase: 'turn' | 'roundOver'
  outcome: Outcome | null
}

export type Action =
  | { type: 'roll'; dice: [number, number] }
  | { type: 'hold'; index: 0 | 1 }
  | { type: 'stop' }
  | { type: 'nextRound' }

export const FIRST_MAX = 3

export function init(players: string[], starter = 0, knight: number | null = null): State {
  const n = players.length
  return {
    players,
    starter,
    order: players.map((_, i) => (starter + i) % n),
    turn: 0,
    throwsThisTurn: 0,
    maxThrows: FIRST_MAX,
    dice: null,
    held: null,
    knight,
    events: [],
    holdUsed: false,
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
  const base = { ...s, results, maxThrows, throwsThisTurn: 0, dice: null, held: null, holdUsed: false, turn: s.turn + 1 }
  if (base.turn < s.order.length) return base
  const low = Math.min(...results.map((r) => r.score))
  const losers = results.filter((r) => r.score === low).map((r) => r.seat).sort((a, b) => a - b)
  const mexes = results.filter((r) => r.score === MEX).length
  return { ...base, turn: s.turn, phase: 'roundOver', outcome: { losers, sips: BASE_SIPS * 2 ** mexes } }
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
      if (sc === GIVE) events.push({ kind: 'give', seat })
      if (sc === 100 && knight === seat) events.push({ kind: 'allButKnight', knight: seat })
      else if (sc % 100 === 0 && sc < MEX && knight !== null) events.push({ kind: 'knightDrinks', knight })
      if (sc === 100 && knight !== seat) {
        knight = seat
        events.push({ kind: 'newKnight', seat })
      }
      const holdUsed = s.holdUsed || s.held !== null
      // 31 doesn't count as a throw: hand out a sip and throw again.
      if (sc === GIVE) return { ...s, dice, held: null, holdUsed, knight, events }
      const next = { ...s, dice, held: null, holdUsed, knight, events, throwsThisTurn: s.throwsThisTurn + 1 }
      const mex = sc === MEX
      return mex || next.throwsThisTurn >= s.maxThrows ? endTurn(next) : next
    }
    case 'hold':
      // One die at most; tapping the held die again lets it go.
      if (s.phase !== 'turn' || !s.dice || s.holdUsed || (a.index !== 0 && a.index !== 1)) return s
      if (s.dice[a.index] > 2) return s // only a 1 or a 2 may stay on the table
      return { ...s, held: s.held === a.index ? null : a.index }
    case 'stop':
      if (s.phase !== 'turn' || s.throwsThisTurn === 0 || !s.dice) return s
      if (score(s.dice[0], s.dice[1]) === GIVE) return s // a 31 must be thrown over
      return endTurn(s)
    case 'nextRound':
      if (s.phase !== 'roundOver' || !s.outcome) return s
      return init(s.players, s.outcome.losers[0], s.knight)
  }
}
