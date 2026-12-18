# Emberfall Court — 96 Cards · 4 Houses · 3 Modes · 12 Rivals

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/alina-dev626/emberfall-court/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/alina-dev626/emberfall-court/reward.svg)

Entry for the [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000)
bounty on [make.fun](https://make.fun).

A complete, original card-duelling game that plays offline in a desktop
browser from static files. Four Houses — Ember ▲, Tide ●, Thorn ◆, Star ★ —
each field 24 cards (96 in the pool: creatures, spells and relics with
costs, attack/health, and the keywords Guard, Swift, Venom, Drain, Thorns).

- **3 modes**: Campaign (climb a ladder of 12 named rivals across 4
  chapters, drafting a reward card after each win), Quick Duel, and Draft
  Forge (pick 1 of 3 fifteen times, then duel with the deck you built).
- **Season Wheel**: each round favours one House with +1 attack — time
  your big turns to your season.
- **The Rival's Tell**: the AI telegraphs its next turn, so every hand is
  a planning decision, not a guess.
- **The Court Ledger**: every summon, clash and season turn is narrated,
  and rivals talk back with their own dialogue.
- Title screen with the full 96-card gallery and rival ladder, a dense
  battle table (both hands, life totals, energy, relics), victory and
  defeat screens, keyboard + mouse, synthesized sound, no network.

Play locally: `node serve.ts`, then open the printed address.
Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` and writes `dossier.json` with the vendored make.fun library.
