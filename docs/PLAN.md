# PLAN: Drinking Games v1

Read first: PRODUCT.md, docs/SCOPE.md (rules + lead defaults), docs/SCOUT.md (versions, gotchas). Those docs win if anything here disagrees.

## Ground rules for the WORKER
- Simplest thing that works. No router, no state library, no CSS framework, no i18n library, no drag-and-drop, no game-state persistence, no wake lock, no sound. No abstraction until a second user of it exists.
- `rules.ts` imports nothing from React and nothing random. Rolled dice and shuffled decks arrive in actions or `init` args.
- An invalid action (wrong phase, keeping zero dice, wrong dice count, guess out of range) makes `reduce` return **the same state object**. It does not throw.
- All user-facing text lives in `src/games/<id>/strings.ts` or `src/shared/strings.ts`. Components contain no English literals.
- TS: `import type` for types, unions instead of `enum`. Keep the scaffold's tsconfig.
- Seat order = index in `players: string[]`. "Next player" = `(i + 1) % n`.
- Run `npm test` and `npm run build` after every step. Don't continue on red.

## Target tree
```
src/
  main.tsx, App.tsx, App.test.tsx, styles.css
  test/setup.ts
  shared/
    rng.ts, rng.test.ts            # rollDie, rollDice, shuffle, makeDeck, mulberry32, seqRng
    players.ts, players.test.ts    # pure list ops + load/save localStorage
    strings.ts
    PlayerSetup.tsx, Die.tsx, PlayingCard.tsx, DrinkCallout.tsx, PassPhone.tsx
  games/
    types.ts, registry.ts, registry.test.ts
    Home.tsx
    mexxen/          index.ts rules.ts rules.test.ts strings.ts MexxenGame.tsx
    fuck-the-dealer/ index.ts rules.ts rules.test.ts strings.ts FtdGame.tsx
    dertigen/        index.ts rules.ts rules.test.ts strings.ts DertigenGame.tsx
public/ icon.svg (+ generated PNGs)
```

## Step 1: Scaffold and tooling
- `npm create vite@latest . -- --template react-ts` in /home/user/drinking-games (keep PRODUCT.md, docs/). `npm i`.
- Dev deps: vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event vite-plugin-pwa @vite-pwa/assets-generator (versions per SCOUT.md).
- vite.config.ts: `/// <reference types="vitest/config" />`, react plugin, `test: { environment: 'jsdom', setupFiles: ['src/test/setup.ts'] }`.
- src/test/setup.ts: `import '@testing-library/jest-dom/vitest'`. Script `"test": "vitest run"`.
- Delete template demo. index.html `lang="en"`, viewport `viewport-fit=cover`.
- verify: `npm test`, `npm run build`, `npm run lint` exit 0.

## Step 2: Shared pure helpers
- rng.ts: `type Rng = () => number`; `rollDie(rng)` 1..6; `rollDice(n, rng)`; `makeDeck()` 52 values, 4 each of 2..14; `shuffle(arr, rng)` Fisher-Yates, new array; `mulberry32(seed)`; `seqRng(values)`.
- players.ts: MIN 2, MAX 12; `addPlayer` trims, rejects empty/duplicate (case-insensitive)/over max; `removePlayer`; `movePlayer(list, i, -1|1)`; `loadPlayers(storage)` key `dg.players`, bad data → `[]`; `savePlayers`.
- verify: tests for seqRng([0,0.999]) → 1 and 6; deck counts; shuffle keeps multiset and doesn't mutate; add/remove/move edge cases; load/save round-trip and corrupt storage.

## Step 3: Mexxen rules
- `score(a,b)`: 2-1 → MEX=1000; doubles d*100; else hi*10+lo. `label(score)`: "Mex", "600", "63".
- State: players, starter, order (seats from starter), turn, throwsThisTurn, maxThrows (3 while first player throws), results, phase 'turn'|'roundOver', outcome {losers, sips}.
- Actions: roll {dice:[a,b]}, stop (only after ≥1 throw), nextRound.
- Turn ends on stop, on reaching maxThrows, or on a Mex (Mex ends turn immediately). After first player's turn, maxThrows = throws used. Last throw counts.
- Round over: losers = all with min score; sips = 2 ** (Mex count among final results).
- nextRound: starter = lowest seat index among losers.
- verify tests: ordering 31<32<41<65<100<200<600<Mex; score(3,6)=score(6,3)=63; first stops after 2 → others max 2, 3rd roll rejected; last throw counts (65 then 31 → 31); first Mex on throw 1 → max 1; tie both lose; 1 Mex → 2 sips, 2 → 4; all Mex → all lose, 2^n; next starter = first tied loser; stop with 0 throws and roll in roundOver rejected.

## Step 4: Fuck the Dealer rules
- `init(players, deck)`; dealer 0; guesser = seat after dealer.
- State: players, deck, played Record<value,count>, dealer, guesser, firstGuess, hint 'higher'|'lower'|null, wrongStreak, phase 'guess1'|'guess2'|'result'|'over', outcome {drinker, sips, card, kind 'first'|'second'|'miss', newDealer|null}.
- Actions: guess {value 2..14}, next.
- Top card deck[0]. Right 1st → dealer 4. Wrong 1st → hint, guess2. Right 2nd → dealer 2. Wrong 2nd → guesser |guess-card|. Resolved card removed, played++.
- Miss → wrongStreak++; any correct → 0. At 3: dealer=(dealer+1)%n, streak 0, outcome.newDealer set, guesser = seat after new dealer. Otherwise guesser = next seat that isn't the dealer.
- Deck empty after resolution → next gives 'over'. Guesses for 4/4 values rejected.
- verify tests: 4/2/difference (card 9, guesses 5 & 12 → 3); hint correct; 3 misses rotate dealer; correct guess resets streak; 2 players same guesser; 4/4 guess rejected; 500 seeded random games all end 'over' with 52 played, sips ≥0 (≤12 for misses), guesser never dealer.

## Step 5: Dertigen rules
- State: players, turn, phase 'collect'|'target'|'result', rolled, needsRoll, keptValues, target, targetLeft, collected, outcome {kind:'under',drinker,sips}|{kind:'exact'}|{kind:'target',drinker,sips}.
- Actions: roll {dice} (length = dice left: 6-kept, or targetLeft); keep {indices} (collect only, ≥1, valid, unique); next.
- When kept reaches 6: sum<30 → under, current drinks 30-sum; 30 → exact; >30 → target = sum-30, phase target, targetLeft 6, collected 0, needsRoll.
- Target roll: hits = dice == target; collected += hits; targetLeft -= hits. If hits 0 or targetLeft 0 → outcome target, drinker (turn+1)%n, sips collected (0 allowed).
- next → turn+1, reset.
- verify tests: keep [] rejected; wrong-length roll rejected; roll when !needsRoll rejected; sum 25 → 5; 30 → nothing; 33 → target 3, hits then miss accumulate; first target roll 0 hits → next drinks 0; all 6 stops; drinker wraps; six single-die keeps work.

## Step 6: Shared UI components
- strings.ts: `drinks(name, n)` with sip/sips, nobodyDrinks, passTo(name), imReady, setup labels.
- PlayerSetup {onDone(players)}: input + Add (Enter adds), list with up/down/remove buttons with aria-labels naming the player; Start disabled until ≥2; loads/saves localStorage.
- Die {value, selected?, onToggle?}: pips, aria-label "Die showing 6"; with onToggle a `<button aria-pressed>`, selected also shows a non-color marker.
- PlayingCard {value}: 2..10, J, Q, K, A.
- DrinkCallout {names, sips}: huge number + names; 0 stated explicitly; role=status aria-live=polite.
- PassPhone {name, onReady, note?}: full screen "Pass to NAME", one big button; next player's info hidden until tapped.
- verify: PlayerSetup add 2 → Start enabled, remount restores; DrinkCallout zero text; Die aria-pressed toggles.

## Step 7: Game screens ×3
- index.ts exports `meta` and `Component`; ids mexxen, fuck-the-dealer, dertigen = folder names; order 1,2,3.
- Each screen: useReducer(reduce, init(...)), rollDice/shuffle(makeDeck()), shared components, one main action per state, small Quit → onExit.
- Mexxen: PassPhone → big dice + label + "Throw 1 of 3", primary Throw, secondary Stop (after 1st throw) → PassPhone next → round results + DrinkCallout + Next round.
- FTD: PassPhone (note "NAME is dealer") → 13-value grid with "x/4", disabled at 4/4 → after wrong 1st: huge HIGHER/LOWER word + arrow + grid → result card + DrinkCallout (+ "NAME is the new dealer") → show "wrong in a row n/3" and cards left → Game over → home.
- Dertigen: PassPhone → Throw → toggle dice, primary "Set aside N" disabled at 0, kept dice + running total visible → under DrinkCallout / "Exactly 30, nobody drinks" / "Target: 3" → target throws with collected count → DrinkCallout for next player (0 explicit) → Next → PassPhone.
- verify: smoke test per game with vi.spyOn(Math,'random') fixed, 3 players, one full turn/round, asserts "X drinks N".

## Step 8: Registry, Home, App + hash
- types.ts: GameMeta {id,title,tile,order?}; GameModule {meta, Component: ComponentType<{players; onExit}>}.
- registry.ts: eager import.meta.glob('./*/index.ts'), sorted by order.
- Home: tile grid + "Players (n)" button.
- App: screen state home | setup(then?) | game(id), players from loadPlayers. Hash two-way `#/`, `#/setup`, `#/play/<id>`; hashchange drives state; unknown → home. Tile with <2 players → setup then that game.
- verify: registry test (meta+Component, unique ids, id == folder, exact order); App test: tap Mexxen → setup → 2 players → Start → Mexxen shows; hash '#/' → home.

## Step 9: PWA and offline
- public/icon.svg; script `generate-pwa-assets` with `pwa-assets-generator --preset minimal-2023 public/icon.svg`; commit PNGs.
- VitePWA autoUpdate, manifest name "Drinking Games", short_name "Drinks", standalone, portrait, dark colors, icons 192/512/maskable; workbox globPatterns js,css,html,svg,png,woff2. Register via virtual:pwa-register; add vite-plugin-pwa/client types.
- verify: build emits dist/sw.js and manifest; precache includes index.html and hashed assets.

## Step 10: Visual design pass via /impeccable
Use the impeccable skill (new-work playbook + craft-floor), PRODUCT.md as brief. Styles in src/styles.css (custom properties, plain CSS). Non-negotiable:
- Dark high-contrast party look; body text ≥4.5:1, big numerals ≥3:1.
- Huge numbers (sips ≥96px at 390px width).
- One main action per screen, primary at bottom in thumb reach; Quit small.
- Unmistakable pass-the-phone screen.
- Tap targets ≥48×48px, ≥8px apart.
- No color-only information.
- prefers-reduced-motion disables non-essential animation (CSS and JS).
- Self-hosted fonts, precached, no CDN.
- Safe-area insets; no horizontal scroll at 360px.
- verify: tests/build green; screenshots at 390×844 of home, setup, each game's main/pass/result screens.

## Step 11: Final gate
- `npm ci && npm run lint && npm test && npm run build` all exit 0; no stray template files.

## CHECKER checklist
1. `npm ci && npm run lint && npm test && npm run build` exit 0; no .only/.skip.
2. Tree matches target; each game folder complete.
3. No react or Math.random in src/games/*/rules.ts.
4. No router dependency.
5. No English literals in .tsx outside strings files (spot-check).
6-8. Every rules case from steps 3-5 present; add one own test per game if a case is missing.
9. SCOPE.md lead defaults implemented as written.
10. Players persist across reload, order too; Start disabled under 2.
11. Home shows 3 tiles in order; copying a game folder adds a 4th tile with no other change (then remove it).
12. Each game playable for a full round; pass screen before each player change; correct drink callouts; one dominant action per state.
13. FTD: 3 misses → dealer change message; empty deck → game over.
14. Back from game returns home; `#/play/dertigen` opens directly (or setup).
15. Smallest tap target ≥48×48px.
16. Contrast ≥4.5:1 for primary text and buttons.
17. Reduced motion: no roll/flip animation.
18. Grayscale: selected die, hint, 4/4 values distinguishable.
19. Offline reload works, fonts render, no network font requests.
20. Manifest valid with 192/512 icons; service worker active.
Report deviations from SCOPE.md as bugs and extras as scope creep.

## Out of scope for v1
Multi-phone join, accounts, other languages, saving game state across reloads (known gap), wake lock, sound/haptics, bluffing or lives in Mexxen, suits in FTD.
