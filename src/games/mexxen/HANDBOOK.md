# Mexxen: handbook

House rules as played in the Drinking Games app (checked 2026-12-18). Two dice, one phone, the lowest throw drinks.
The same rules live in the "Mexxen handbook" Claude Doc, and `handbook.test.ts` in this folder tests every rule.

## What you need
- 2 or more players, seated in a fixed order. The app rolls the dice.

## Reading a throw
The highest die comes first.
- **Normal throw:** 6 and 3 is **63**.
- **Double:** 100 times the die: 1-1 is **100** up to 6-6 is **600**.
- **MEXX!:** 2 and 1, the best throw.
- **31:** never a score (see 31 below), so the worst score is 32.

Order: 32 < 41 < … < 65 < 100 < 200 < … < 600 < MEXX!

## A round
1. The first player throws up to 3 times and may stop after any throw (*Stop, this is my score*).
2. The number of throws the first player used is the max for everyone else this round.
3. Only your last throw counts.
4. Everyone else throws in seat order, up to the max.
5. MEXX! ends your turn at once.
6. When everyone has thrown, the round is over.

## Leaving a die on the table
- After a throw, you may leave a die showing **1 or 2** on the table; the next throw rolls only the other die. Other numbers can't stay.
- **Each die once per turn.** A die that stayed on the table can't stay again, but the other die can. Example: 1-3, leave the 1; next throw gives 1-1; now leave the new 1 and reroll the first one. But 4-1, leave the 1, then 5-1: the 1 already stayed and the 5 is too high, so no keeping.
- Tap the kept die again before throwing to change your mind.

## 31: hand out a sip
- Throw 31: give 1 sip to another player.
- The throw doesn't count: throw again. Your throw count and the round's max don't change. You can't stop on a 31.

## The knight
- Throw 1-1 (100) and you become the **knight**. You stay knight across rounds.
- **Every double makes the knight drink 1 sip**, the knight's own doubles included.
- Someone else throws 1-1: the old knight drinks 1 sip, then the thrower is the new knight.
- The knight throws 1-1 again: everybody except the knight drinks 1 sip.
- No knight yet: a double sets nothing off.

## Who drinks at the end of the round
- The lowest score drinks **2 sips**, doubled for every MEXX! as a final score: 1 MEXX! = 4, 2 = 8, 3 = 16.
- A tie for lowest: everyone on that score drinks.

## Next round
- The loser starts. With a tie, the tied player who sits first at the table starts.
- No lives, no elimination, no bluffing.

## Examples
- Ann throws 53 and stops (max 1). Bob throws 32, Cat 64. Bob drinks 2 sips.
- Ann throws 41, keeps the 1, throws a 2: MEXX!, turn over (max 2). Bob and Cat both end on 42: both drink 4 sips.
- Ann throws 3-1: she gives a sip and throws again, still on throw 1. She throws 1-1: knight. Bob throws 4-4: Ann drinks 1. Bob throws 1-1: Ann drinks 1 and Bob is the new knight.

## How other groups play it (online research, 2026-12-18)
Our scoring, MEXX!, the 31 rule and the first-player max match the common Dutch rules. Differences found:
- **Which die you may leave:** we follow drinkspel.nl and the Fandom wiki: only a 1 or a 2, once (adopted 2026-12-18). The Game Room lets you keep any one die.
- **Knight (ridder):** drinkspel.nl has the knight drink **half a glass** for every hundred **except 100**, and the title passes on 100 without the old knight drinking. We keep Bart's own rule: every double including 1-1, 1 sip.
- **Ties for lowest:** drinkspel.nl and Fandom have the tied players throw again (one die, or an extra round, doubled on a new tie). We let all of them drink.
- **MEXX! penalty:** drinkspel.nl adds 1 extra per MEXX!; Fandom and The Game Room raise the stake. We double, and Bart confirmed we keep it that way (2026-12-18).
- **Max throws:** Fandom says everyone gets 3 unless the first player throws MEXX! early; drinkspel.nl gives everyone 3. We follow the first player's count (The Game Room).
- **Extras we don't play:** *Vast* (call "vast" when someone matches the lowest), *Laag* (32 ends your turn), bluffing with a cup (The Game Room, Blind Mexxen), points on a die instead of sips.

Sources: [drinkspel.nl](https://drinkspel.nl/mexen) · [Fandom wiki](https://drankspellen.fandom.com/nl/wiki/Mexxen) · [The Game Room](https://www.thegameroom.org/mexxen/)
