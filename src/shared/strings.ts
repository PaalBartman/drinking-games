const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export const joinNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

export const s = {
  appName: 'Drinking Games',
  sips: (n: number) => plural(n, 'sip', 'sips'),
  drinks: (names: string[], n: number) =>
    `${joinNames(names)} ${plural(names.length, 'drinks', 'drink')} ${n} ${plural(n, 'sip', 'sips')}`,
  luckyZero: 'Zero. Lucky.',
  nobodyDrinks: 'Nobody drinks',
  passTo: 'Pass the phone to',
  imReady: "I'm ready",
  quit: 'Quit',
  players: (n: number) => `Players (${n})`,
  homeLead: 'Pick a game. One phone, pass it round.',
  setupTitle: 'Who is playing?',
  setupHint: 'Seat order is turn order. 2 to 12 players.',
  nameLabel: 'Player name',
  namePlaceholder: 'Name',
  add: 'Add',
  start: 'Start',
  needMore: (n: number) => `Add ${n} more ${plural(n, 'player', 'players')}`,
  moveUp: (name: string) => `Move ${name} up`,
  moveDown: (name: string) => `Move ${name} down`,
  remove: (name: string) => `Remove ${name}`,
  die: (v: number) => `Die showing ${v}`,
  kept: 'kept',
  rules: 'Rules',
  standardRules: 'Standard rules',
  yourRules: 'Your rules (last game)',
  standardWas: (v: string) => `standard: ${v}`,
  playMine: 'Play with my rules',
  playPreset: (label: string) => `Play: ${label}`,
  changeRules: 'Change rules',
  changeRulesLead: 'Your changes are saved on this phone for next time.',
  saveAndPlay: 'Save and play',
  resetToStandard: 'Back to standard',
  cancel: 'Cancel',
  on: 'On',
  off: 'Off',
  less: (label: string) => `Less: ${label}`,
  more: (label: string) => `More: ${label}`,
  card: (v: number) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[v] ?? String(v),
  cardName: (v: number) =>
    ({ 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' })[v] ?? String(v),
}
