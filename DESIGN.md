---
name: Drinking Games
description: The lit menu board of a Dutch snackbar at 2am, on one phone passed round the table.
colors:
  night-steel: "#141210"
  steel-raised: "#201d1a"
  steel-rim: "#3a352f"
  cream: "#f6efe2"
  cream-dim: "#c4baa8"
  snack-yellow: "#ffd31a"
  yellow-glow: "#ffe46b"
  yellow-rim: "#c99a00"
  ink: "#17130f"
  ink-soft: "#4a3d1c"
  ketchup: "#b5121b"
typography:
  display:
    fontFamily: "Archivo Variable, Arial Narrow, sans-serif"
    fontSize: "56px"
    fontWeight: 850
    lineHeight: 0.92
    fontVariation: "'wdth' 70"
  price:
    fontFamily: "Archivo Variable, Arial Narrow, sans-serif"
    fontSize: "112px"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 70"
  body:
    fontFamily: "Archivo Variable, Arial Narrow, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Archivo Variable, Arial Narrow, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 85"
rounded:
  pill: "999px"
  md: "14px"
  sm: "12px"
spacing:
  gap: "16px"
  edge: "16px"
components:
  button-primary:
    backgroundColor: "{colors.snack-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "68px"
  button-secondary:
    backgroundColor: "{colors.steel-raised}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    height: "56px"
  panel:
    backgroundColor: "{colors.snack-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  pass-screen:
    backgroundColor: "{colors.snack-yellow}"
    textColor: "{colors.ink}"
---

# Design System: Drinking Games

## Overview
**Creative North Star: "The Snackbar Menu Wall"**

A dark steel wall at night with backlit yellow menu panels. The panel holds the one thing to read right now: what game, whose turn, who drinks how many sips. Everything else stays on the dark wall in cream. Built for a dim room, a tipsy reader and a phone at arm's length.

**Key Characteristics:**
- Dark ground chosen for the scene (dim party room), yellow light where the answer is.
- Condensed extra-bold uppercase display, tabular figures everywhere.
- Signature: the menu price line, name then dotted leader then a big ketchup-red number with SIPS.
- The pass-the-phone screen is the whole screen lit yellow.

## Colors
Committed: steel neutrals plus one saturated yellow that owns the important regions; ketchup red only for prices (sips, target number, tile gear).
- **Night Steel** (#141210): page ground. **Steel Raised** (#201d1a): rows, secondary buttons, value grid. **Steel Rim** (#3a352f): borders.
- **Cream** (#f6efe2) text on steel; **Cream Dim** (#c4baa8) secondary text (9.7:1).
- **Snack Yellow** (#ffd31a) panels, primary buttons, selection; **Yellow Glow** (#ffe46b) the radial light at a panel's top; **Yellow Rim** (#c99a00) panel border.
- **Ink** (#17130f) text on yellow (12.8:1); **Ink Soft** (#4a3d1c) secondary on yellow; **Ketchup** (#b5121b) prices on yellow (4.8:1).

**The One Light Rule.** One lit panel per screen region carries the answer; never yellow as decoration.

## Typography
**Display/Body:** Archivo Variable (self-hosted via @fontsource-variable/archivo, wdth axis). Display at width 70%, weight 850, uppercase; body at normal width.
- **Display** 56px / 0.92 screen titles; pass name clamp(72px, 26vw, 120px); tile titles 46px.
- **Price** 112px / 0.82, weight 900, ketchup: sips. Target number 104px. Mexxen score label 80px yellow.
- **Body** 18px / 1.4. **Label** 14-16px, width 85%, uppercase, tracked 0.04em: status lines and stat chips.

## Layout
Single column, 16px edges plus safe-area insets, 16px gap. Every screen is a flex column with the primary action pinned at the bottom (`.bottom`, margin-top auto). Works from 360px with no horizontal scroll.

## Elevation & Depth
Flat steel with lit panels. Panels: 2px yellow-rim border, 4px steel-raised outer ring, soft warm glow `0 10px 30px -8px rgb(255 200 0 / .28)`. Dice and cards: `0 6px 14px -6px rgb(0 0 0 / .7)`.

## Shapes
14px radius for panels, buttons and inputs; 12px for icon buttons and value cells; pills for chips, Quit and notes; dice radius 20% of size.

## Components
- **Primary button:** yellow slab, ink caps 26px, 68px tall, full width. On the pass screen it inverts to ink with yellow text. Disabled: transparent with dashed rim and dim text (shape change, not only color).
- **Secondary button:** steel raised, 2px rim, 56px.
- **Lit panel / drink callout:** price line + plain sentence ("Lotte drinks 1 sip"), role=status.
- **Die:** cream with ink pips, 96px (84px when 5-6 dice). Selected or hit: yellow, lifted, ringed, plus an ink check badge.
- **Value cell (FTD):** rank + "n/4"; all four played: dashed border and struck-through rank.
- **Icons:** authored 24px SVG strokes (2.75) in `shared/Icon.tsx`; no glyph icons.

## Do's and Don'ts
### Do:
- **Do** put the one answer of a screen in a lit yellow panel and the primary action at the bottom.
- **Do** pair every color state with a shape or text cue (check badge, dashed border, strike-through, LOWEST tag).
- **Do** keep tap targets at least 48px and honor prefers-reduced-motion (flicker, tumble, deal all off).
### Don't:
- **Don't** add labels above headings; status lines go below the title.
- **Don't** use yellow for decoration or red for anything but prices.
- **Don't** load fonts from a CDN.
