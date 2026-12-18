/** Rule options a game offers, the standard set, and saving a changed set per game on this phone. */

export type RuleValue = boolean | number | string
export type RuleSet = Record<string, RuleValue>

export type RuleOption =
  | { key: string; label: string; help?: string; kind: 'toggle' }
  | { key: string; label: string; help?: string; kind: 'number'; min: number; max: number }
  | { key: string; label: string; help?: string; kind: 'choice'; choices: { value: string; label: string }[] }

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const key = (gameId: string) => `dg.rules.${gameId}`

/** Keeps only known options with a value of the right kind; anything else falls back to the standard. */
export function clean(options: RuleOption[], standard: RuleSet, data: unknown): RuleSet {
  const src = data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
  const out: RuleSet = {}
  for (const o of options) {
    const v = src[o.key]
    const ok =
      o.kind === 'toggle'
        ? typeof v === 'boolean'
        : o.kind === 'number'
          ? typeof v === 'number' && Number.isInteger(v) && v >= o.min && v <= o.max
          : o.choices.some((c) => c.value === v)
    out[o.key] = ok ? (v as RuleValue) : standard[o.key]
  }
  return out
}

export const sameRules = (options: RuleOption[], a: RuleSet, b: RuleSet) => options.every((o) => a[o.key] === b[o.key])

/** The options whose value differs from the standard set. */
export const changed = (options: RuleOption[], rules: RuleSet, standard: RuleSet) =>
  options.filter((o) => rules[o.key] !== standard[o.key])

/** The saved set for this game, or null when none is saved (or it equals the standard). */
export function loadRules(storage: KV, gameId: string, options: RuleOption[], standard: RuleSet): RuleSet | null {
  try {
    const raw = storage.getItem(key(gameId))
    if (raw === null) return null
    const rules = clean(options, standard, JSON.parse(raw))
    return sameRules(options, rules, standard) ? null : rules
  } catch {
    return null
  }
}

export function saveRules(storage: KV, gameId: string, options: RuleOption[], standard: RuleSet, rules: RuleSet) {
  if (sameRules(options, rules, standard)) storage.removeItem(key(gameId))
  else storage.setItem(key(gameId), JSON.stringify(clean(options, standard, rules)))
}

export function valueText(o: RuleOption, v: RuleValue): string {
  if (o.kind === 'toggle') return v ? 'On' : 'Off'
  if (o.kind === 'choice') return o.choices.find((c) => c.value === v)?.label ?? String(v)
  return String(v)
}
