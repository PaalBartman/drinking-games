/** Ace is low: A = 1 up to K = 13. */
export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
export const MISSES_TO_PASS = 3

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
}

export type Action = { type: 'guess'; value: number } | { type: 'next' }

export function init(players: string[], deck: number[]): State {
  return {
    players,
    deck,
    played: Object.fromEntries(VALUES.map((v) => [v, 0])),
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
  const pass = streak >= MISSES_TO_PASS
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
      sips: kind === 'first' ? 4 : kind === 'second' ? 2 : Math.abs(value - card),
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
  if (!VALUES.includes(a.value) || s.played[a.value] >= 4) return s
  const card = s.deck[0]
  if (s.phase === 'guess1') {
    if (a.value === card) return resolve(s, 'first', a.value)
    return { ...s, phase: 'guess2', firstGuess: a.value, hint: card > a.value ? 'higher' : 'lower' }
  }
  if (a.value === s.firstGuess) return s // same value twice is a double tap, not a guess
  return resolve(s, a.value === card ? 'second' : 'miss', a.value)
}
