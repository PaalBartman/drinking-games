# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
React + Vite + TypeScript, static site, PWA, no backend in v1. Hosting: Vercel (planned). Chosen in scoping with Bart, 2026-12-18.

## Users
Bart and his friends (Dutch, 20s-30s) at a party or pre-drinks, sitting around a table. One phone is passed around. Players are tipsy, the room is loud and often dim, attention is short.

## Product Purpose
A home screen of tiles, one per drinking game. Tap a tile, set up players once, play. The app rolls the dice and deals the cards, enforces the house rules, tracks whose turn it is and says plainly who drinks how many sips. Success: a group plays a full game without arguing about rules and without real dice or cards.

## Positioning
Bart's own house rules for Dutch party classics (Mexxen, Dertigen) plus Fuck the Dealer, in one place, with nothing needed on the table but drinks.

## Operating Context
One phone, passed hand to hand, held at arm's length, wet fingers, bad light. Sessions last 15 min to hours. Offline must work.

## Capabilities and Constraints
- One folder per game under src/games/<game>/; the home screen builds tiles from those folders automatically.
- v1 games: Mexxen, Fuck the Dealer, Dertigen (rules in docs/SCOPE.md). All penalties in sips.
- English only in v1, but all UI text in one place per game so other languages can follow.
- Later (not v1): other phones join via code/QR (Supabase), public launch, other languages.

## Brand Commitments
None yet. Working name: "Drinking Games". Voice: short, cheeky, clear. Swearing in game names is fine (Fuck the Dealer).

## Evidence on Hand
No logos, imagery or copy supplied. Do not fabricate testimonials or stats.

## Product Principles
1. The rule is always visible: the screen says what happens and who drinks, no mental maths.
2. Readable from across the table: huge numbers and targets, one action per screen.
3. Passing the phone is the core interaction: every turn change is obvious.
4. Adding a game is adding a folder.

## Accessibility & Inclusion
Large tap targets (min 48px), high contrast for dim rooms, no info carried by color alone, respects reduced motion.
