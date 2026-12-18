# Scope (agreed with Bart, 2026-12-18)

Goal: web app on one phone passed around. Home screen = one tile per game. Player setup once per session, shared by all games. App rolls dice / deals cards virtually, tracks turns, says who drinks how many sips. English only (strings kept per game for later i18n). PWA, offline, mobile-first.

Not in v1: multi-phone join (code/QR, Supabase later), accounts, other languages, public launch.

## Mexxen
- Two dice, highest die first: 6 and 3 = 63.
- Doubles beat that: 1-1 = 100 ... 6-6 = 600.
- 2-1 = Mex, best throw.
- First player of the round throws up to 3 times (may stop early); the number of throws they used is the max for everyone else that round. Each player's LAST throw counts.
- Lowest throw of the round drinks (1 sip base; assumption: 1 sip, doubled per Mex thrown in the round). Ties for lowest: all tied drink.
- Between throws you may leave one die on the table (tap it); the next throw rolls only the other die. Choose again after every throw, but a die can be left on the table only ONCE per turn. A 2-1 is shown as "MEXX!". (Added by Bart 2026-12-18.)
- 31 = hand out 1 sip to another player; the throw doesn't count (throw again, the throw count and max don't change). A 31 can't be a final score.
- Knight: throwing 1-1 makes you the knight (title stays across rounds). Every double (incl. the knight's own, incl. 1-1 by someone else) makes the knight drink 1 sip. 1-1 by another player moves the title to them (old knight drinks first). Knight throws 1-1 again: everyone except the knight drinks 1 sip.
- Round end: lowest final score drinks 2 sips, doubled per MEXX! (1 = 4, 2 = 8).
- No bluffing, no lives. Loser starts the next round (assumption).

## Fuck the Dealer
- One dealer holds a 52-card deck; the others guess the next card's value (2..A, A high = 14) in turn.
- Wrong first guess: dealer says higher or lower; player guesses again.
- Right first time: dealer drinks 4 sips. Right second time: dealer drinks 2. Wrong twice: player drinks |guess - card| sips.
- Played cards stay visible, grouped by value (show count per value).
- After 3 players in a row guess wrong (both guesses wrong), deck passes to the next player as dealer (counter resets). Game ends when deck is empty.

## Dertigen
- Throw 6 dice; after each throw set aside at least one die; continue until all 6 set aside.
- Sum < 30: drink the difference. Sum == 30: nothing.
- Sum > 30: overshoot = target number (1..6). Throw all 6 dice; keep every die showing the target; keep throwing the remaining dice while each throw hits at least one target; stop when a throw hits none or all 6 are kept.
- The next player drinks the number of target dice collected (plain count).

## Defaults chosen by lead (pending Bart's correction)
- Mexxen: only Mex on players' counted (final) throws doubles the sips. Ties for lowest: all tied drink; the first tied player in seat order starts next round. If everyone ties, everyone drinks.
- FTD: new dealer = the player after the current dealer in seat order; guessing restarts with the player after the new dealer. Second guess is not restricted, but the hint is shown big. Values whose 4 cards are all played are greyed out.
- Dertigen: the player who drinks the target dice still takes their own normal turn next. Turn order = seat order.

## Rule changes adopted by Bart from online research (2026-12-18)
- Mexxen: only a die showing 1 or 2 may be left on the table (once per turn).
- Fuck the Dealer: ace is low (A = 1 ... K = 13).
- Dertigen over 30: the next player drinks the numbers on the saved target dice (the overshoot itself is not drunk; Bart dropped that on 2026-12-18).
- Dertigen Duiken (Bart's own rule): a total under 10 hands out (10 - total) x 10 sips; exactly 10 drinks nothing, like 30.
- Dertigen hunt (Bart): Continue or Stop before every target throw; saving all six = power-up to the next number (up to 6); each saved die adds its own number.
- Kept as is: MEXX! doubling; Bart's knight rule (every double incl. 1-1, 1 sip).
See src/games/<game>/HANDBOOK.md for the full rules per game.
