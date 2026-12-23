# Rule sets: how every game loads its rules

This applies to every game folder in `src/games/`. A new game is not done until it follows it.
`src/shared/rules.test.ts` fails for any game that leaves something out.

## What a game folder exports (in `index.ts`)
- `options`: the rules a player can change. Each one is a switch (`toggle`), a number with a min and a max (`number`), or a pick from a list (`choice`).
- `presets`: ready-made rule sets.
  - The **first preset is `standard`**: the rules most groups play, from the research in the game's `HANDBOOK.md`.
  - More presets (such as `house`) are optional.
  - Every preset gives a value for every option.

## How a game is loaded
1. The player picks a game, and the rules screen opens before the first turn.
2. **The player's own rules always come first.** If they changed rules for this game before, "Play with my rules" is the main button, and it lists what differs from the standard.
3. Then the presets, standard first. With no rules saved, "Play: Standard" is the main button.
4. "Change rules" is optional. It is never forced.
5. A changed set is saved on the phone per game (`localStorage` key `dg.rules.<game id>`). Changing everything back to the standard forgets the saved set.
6. The chosen set reaches the game as the `rules` prop. The game's reducer keeps it in its state and carries it into the next round.

## Choosing options
Only offer a rule that groups really play differently, as found in the handbook research or asked for by a player. Each option doubles the cases the game must get right, so add a test for every option.

## Sip counter (every game)
- Every sip a game hands out goes into the shared counter (`src/shared/sips.ts`): call `useSips()?.record([{ name, sips }])` from the tap that caused it, once per throw or guess. Never record while rendering or in an effect.
- When a player gives sips away, show `SplitSips` (`src/shared/SplitSips.tsx`) so the app knows who drinks.
- The counter runs across all games until someone taps "New night". It counts what the app told people to drink.

## Home button (every game)
- The bar above every game screen, including the pass-the-phone screen, has a **Home** button. It's shared (`src/shared/GameBar.tsx`), so no game builds its own.
- Before the game has started (the rules screen), Home asks "Leave?" first. Once the game has started, Home goes straight back to the menu.
