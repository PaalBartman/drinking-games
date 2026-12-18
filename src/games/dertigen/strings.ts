export const t = {
  title: 'Dertigen',
  gear: '6 dice',
  tile: 'Six dice. Aim for 30 or pass the pain on.',
  goal: 'Set aside at least one die each throw. Under 30: drink the gap. Over 30: hunt the target.',
  total: (sum: number, kept: number) => `Total ${sum} · ${kept}/6 kept`,
  throwN: (n: number) => `Throw ${n} ${n === 1 ? 'die' : 'dice'}`,
  pick: 'Tap the dice to set aside',
  setAside: (n: number) => (n === 0 ? 'Pick at least one die' : `Set aside ${n}`),
  under: (sum: number) => `${sum}. Short of 30.`,
  exact: 'Exactly 30',
  dive: (sum: number) => `${sum}. Duiken!`,
  diveGive: (name: string, sips: number) => `${name} hands out ${sips} sips`,
  diveRule: (sum: number, sips: number) => `Under 10: ${10 - sum} × 10 = ${sips}. Split them over the others however you like.`,
  over: (sum: number) => `${sum}. Over 30!`,
  target: 'Target',
  targetRule: (target: number, next: string) =>
    `${next} already drinks ${target}. Throw every die: each ${target} is saved and adds ${target} more. Keep going while you hit one. Save all six for a power-up. You may stop whenever you want.`,
  targetSum: (over: number, values: number[]) => {
    const groups = [...new Set(values)].map((v) => `${values.filter((x) => x === v).length} × ${v}`)
    return [`${over} over 30`, ...groups].join(' + ') + ` = ${over + values.reduce((a, b) => a + b, 0)}`
  },
  powerUp: (target: number) => `Power-up! All six saved. Now save ${target}s with all six dice.`,
  collected: (n: number) => `Collected: ${n}`,
  nextTurn: 'Next turn',
  continueHunt: (n: number) => `Continue: throw ${n} ${n === 1 ? 'die' : 'dice'}`,
  stopHunt: 'Stop here',
  keptLabel: 'Set aside',
}
