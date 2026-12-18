# Scout report (2026-12-18)

## 1. Versions (npm `latest`, checked today; Node in container v22.23.5)
| pkg | version | note |
|---|---|---|
| vite | 8.4.4 | Rolldown-based; Node ^20.19 or >=22.12 |
| react / react-dom | 19.3.1 | @types/react 19.3.4, @types/react-dom 19.3.0 |
| typescript | 7.1.2 | Native (Go) compiler, `tsc` bin unchanged. create-vite 9.4.1 pins `~7.0.2`; either works |
| @vitejs/plugin-react | 6.3.1 | peer vite ^8 only; no Babel by default (Babel/React Compiler are optional peers) |
| vite-plugin-pwa | 2.0.0 | new major (Oct 2026); peer vite <=8 OK. Types: `vite-plugin-pwa/client`; React hook `virtual:pwa-register/react` |
| vitest | 5.1.2 | Node ^22.12 / ^24 / >=26 |
| @testing-library/react | 16.3.3 | also install `@testing-library/dom` (peer ^10) |
| @testing-library/jest-dom | 8.0.0 | setup: `import '@testing-library/jest-dom/vitest'` |
| @testing-library/user-event / jsdom | 14.6.15 / 31.3.0 | |
| react-router | 8.5.5 | **Not needed.** |

Gotchas: scaffold with `npm create vite@latest -- --template react-ts` and keep its tsconfig (`moduleResolution: bundler`, `verbatimModuleSyntax` means type-only imports need `import type`; `erasableSyntaxOnly` means no `enum`, use union types). The template uses oxlint instead of ESLint. `types: ["vite/client"]` gives `import.meta.glob` types. Configure Vitest in `vite.config.ts` with `/// <reference types="vitest/config" />` and `test: { environment: 'jsdom', setupFiles: [...] }`.

Router: use none. `App` holds `screen: {kind:'home'} | {kind:'setup'} | {kind:'game', id}` in state. Optionally mirror it to `location.hash` so the Android back button works. With no routes the PWA navigation fallback is trivial.

## 2. Game auto-discovery
```ts
// src/games/types.ts
export type GameMeta = { id: string; title: string; tile: string; accent: string; order?: number };
export type GameModule = { meta: GameMeta; Component: React.ComponentType<{ players: string[]; onExit: () => void }> };
// src/games/registry.ts
const mods = import.meta.glob<GameModule>('./*/index.ts', { eager: true });
export const games = Object.values(mods)
  .sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99) || a.meta.title.localeCompare(b.meta.title));
// src/games/mexxen/index.ts
export const meta: GameMeta = { id: 'mexxen', title: 'Mexxen', tile: 'Lowest throw drinks', accent: '#f5c518' };
export { MexxenGame as Component } from './MexxenGame';
```
Eager glob means everything is bundled and precached, so it works offline. Add a test that checks every module has `meta` and `Component` and that ids are unique. Keep UI strings in `src/games/<game>/strings.ts`.

## 3. Rule edge cases (rules unchanged; **Q** = ask Bart)
**Mexxen**
- Ranking low to high: 31 < 32 < 41 ... < 65 < 100 (1-1) < 200 ... < 600 < Mex (21). 31 is the lowest throw. Normalise dice as high die first. Mex is not 12/21 numerically.
- The first player's throw count sets the max (1-3). Stopping after one throw, or throwing Mex, sets max = 1. Later players may also stop early. Only the last throw counts.
- Sips = 1 x 2^(number of Mex). **Q:** count only Mex on players' final throws, or every Mex thrown (also ones thrown over)?
- **Q:** If the lowest throw is tied, who starts the next round? (Suggestion: the first tied player in seat order.) If everyone throws Mex, everyone ties for lowest; confirm that everyone drinks.

**Fuck the Dealer**
- Values 2..14, 4 of each, suits irrelevant. Each guesser turn uses exactly one card, so the deck cannot run out mid-turn. The game ends after card 52 is resolved.
- Wrong twice: sips = |second guess - card| (1..12).
- Count 3 wrong in a row (both guesses wrong) per dealer. Any correct guess resets the counter. A dealer change resets it.
- The dealer never guesses. With 2 players the same person guesses every turn.
- **Q:** Is the "next player" who becomes dealer the one after the dealer, or the one after the last guesser? Where does guessing restart after a change?
- **Q:** Should the second guess be limited to the hinted side, and should values with all 4 cards already played be greyed out? Or should the app allow any guess?

**Dertigen**
- At least 1 die set aside per throw, so at most 6 throws. The UI must block "throw" with zero dice selected. The player chooses which dice; there is no auto-pick.
- Sum 6..36. Below 30: the thrower drinks 30 - sum (1..24). Exactly 30: nothing. Above 30: target = sum - 30 (1..6).
- Target phase: the first throw uses all 6 dice. If it hits zero, the count is 0 and the next player drinks 0; show that explicitly. Stop when all 6 dice are kept. Count = kept dice (0..6).
- **Q:** Does the target player still take their own normal turn next? (Assume yes.) The game has no end; the turn order just loops.

## 4. Testing rules engines
- Write each game as pure TS (`engine.ts`) with no React: `reduce(state, action) => state`, plus helpers (`scoreMexxen`, `compare`, `sipsFor`).
- Put randomness at the edge: `type Rng = () => number` (range [0,1)), `rollDie = rng => 1 + Math.floor(rng() * 6)`, and a Fisher-Yates `shuffle(deck, rng)`. Better still, put the rolled values in the action (`{type:'roll', dice:[6,3]}`), so tests never need an RNG.
- In tests, use `seqRng([..])` to return fixed values, or a seeded mulberry32 for property loops. For example: run 10k random FTD games and check that 52 cards are used and the sips are always >= 0.
- Use table-driven `it.each` for the Mexxen ordering and the sips maths. Keep component tests few: tap the tile, set up players, see "X drinks N".
