export type Rng = () => number

export const rollDie = (rng: Rng): number => 1 + Math.floor(rng() * 6)

export const rollDice = (n: number, rng: Rng): number[] =>
  Array.from({ length: n }, () => rollDie(rng))

/** 52 card values: four each of 2..14 (ace high = 14). Suits don't matter. */
export const makeDeck = (): number[] =>
  Array.from({ length: 52 }, (_, i) => 2 + Math.floor(i / 4))

export function shuffle<T>(arr: readonly T[], rng: Rng): T[] {
  const out = arr.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Returns the given values in order, cycling. For tests. */
export function seqRng(values: number[]): Rng {
  let i = 0
  return () => values[i++ % values.length]
}
