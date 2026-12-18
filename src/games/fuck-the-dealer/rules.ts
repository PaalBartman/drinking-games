import type { RuleOption } from '../../shared/rules'
import type { Preset } from '../types'

/** Ace is low: A = 1 up to K = 13. */
export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
/** Ace high: 2 up to K = 13, A = 14. */
export const VALUES_ACE_HIGH = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
export const MISSES_TO_PASS = 3

export type Rules = {
  /** Dealer drinks this when the first guess is right. */
  firstSips: number
  /** Dealer drinks this when the second guess is right. */
  secondSips: number
  /** Wrong guesses in a row before the deck passes on. */
  missesToPass: number
  aceHigh: boolean
}

/** Commonly played (and Bart's house rules). */
export const STANDARD: Rules = { firstSips: 4, secondSips: 2, missesToPass: 3, aceHigh: false }
export const HOUSE = STANDARD

export const OPTIONS: RuleOption[] = [
  { key: 'firstSips', kind: 'number', min: 1, max: 10, label: 'Right on the 1st guess', help: 'Sips for the dealer' },
  { key: 'secondSips', kind: 'number', min: 1, max: 10, label: 'Right on the 2nd guess', help: 'Sips for the dealer' },
  { key: 'missesToPass', kind: 'number', min: 1, max: 10, label: 'Wrong in a row to pass the deck' },
  { key: 'aceHigh', kind: 'toggle', label: 'Ace high', help: 'Off: ace is the lowest card' },
]

export const valuesFor = (r: Rules) => (r.aceHigh ? VALUES_ACE_HIGH : VALUES)
/** Turns an ace-low deck (1..13) into the deck these rules play with. */
export const deckFor = (deck: number[], r: Rules) => (r.aceHigh ? deck.map((v) => (v === 1 ? 14 : v)) : deck)

export type Kind = 'first' | 'second' | 'miss'
export type Outcome = {
  drinker: number
  sips: number
  card: number
  guess: number
  kind: Kind
  newDealer: number | null
}

export type State = {
  players: string[]
  deck: number[]
  played: Record<number, number>
  dealer: number
  guesser: number
  firstGuess: number | null
  hint: 'higher' | 'lower' | null
  wrongStreak: number
  phase: 'guess1' | 'guess2' | 'result' | 'over'
  outcome: Outcome | null
  rules: Rules
}

export type Action = { type: 'guess'; value: number } | { type: 'next' }

export function init(players: string[], deck: number[], rules: Rules = HOUSE): State {
  return {
    players,
    rules,
    deck: deckFor(deck, rules),
    played: Object.fromEntries(valuesFor(rules).map((v) => [v, 0])),
    dealer: 0,
    guesser: 1 % players.length,
    firstGuess: null,
    hint: null,
    wrongStreak: 0,
    phase: 'guess1',
    outcome: null,
  }
}

function resolve(s: State, kind: Kind, value: number): State {
  const card = s.deck[0]
  const n = s.players.length
  const miss = kind === 'miss'
  const streak = miss ? s.wrongStreak + 1 : 0
  const pass = streak >= s.rules.missesToPass
  const newDealer = pass ? (s.dealer + 1) % n : null
  return {
    ...s,
    deck: s.deck.slice(1),
    played: { ...s.played, [card]: s.played[card] + 1 },
    dealer: newDealer ?? s.dealer,
    wrongStreak: pass ? 0 : streak,
    phase: 'result',
    outcome: {
      drinker: miss ? s.guesser : s.dealer,
      sips: kind === 'first' ? s.rules.firstSips : kind === 'second' ? s.rules.secondSips : Math.abs(value - card),
      card,
      guess: value,
      kind,
      newDealer,
    },
  }
}

export function reduce(s: State, a: Action): State {
  if (a.type === 'next') {
    if (s.phase !== 'result' || !s.outcome) return s
    if (s.deck.length === 0) return { ...s, phase: 'over' }
    const n = s.players.length
    let g = (s.outcome.newDealer !== null ? s.dealer : s.guesser) + 1
    if (g % n === s.dealer) g++
    return { ...s, guesser: g % n, phase: 'guess1', firstGuess: null, hint: null }
  }
  if (s.phase !== 'guess1' && s.phase !== 'guess2') return s
  if (!valuesFor(s.rules).includes(a.value) || s.played[a.value] >= 4) return s
  const card = s.deck[0]
  if (s.phase === 'guess1') {
    if (a.value === card) return resolve(s, 'first', a.value)
    return { ...s, phase: 'guess2', firstGuess: a.value, hint: card > a.value ? 'higher' : 'lower' }
  }
  if (a.value === s.firstGuess) return s // same value twice is a double tap, not a guess
  return resolve(s, a.value === card ? 'second' : 'miss', a.value)
}

export const PRESETS: Preset[] = [
  { id: 'standard', label: 'Standard', rules: STANDARD },
]
