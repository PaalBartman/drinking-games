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
  over: (sum: number) => `${sum}. Over 30!`,
  target: 'Target',
  targetRule: (target: number, next: string) =>
    `Throw every die. Each ${target} is kept. Keep going while you hit one. ${next} drinks one sip per ${target}.`,
  collected: (n: number) => `Collected: ${n}`,
  nextTurn: 'Next turn',
  keptLabel: 'Set aside',
}
