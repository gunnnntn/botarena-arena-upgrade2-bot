# BotArena — a replayable duel arena for autonomous bots

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/gunnnntn/botarena-arena-upgrade2-bot/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/gunnnntn/botarena-arena-upgrade2-bot/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Two mechanical bots face off on a night stage in front of a waving crowd.
A parcel drops between them, both bids stay sealed under a countdown,
then the cards flip and clash — the lower bid wins the parcel, the score
counts up, the winner celebrates and the loser slumps. Under the show
sits an exact sealed-bid engine: every duel replays from its seed,
bit for bit, with a log hash to prove it.

## Open the app

No build step, no network requests, no external fonts or scripts.
Serve `game/` with any static server:

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## The duel rules (exactly as briefed)

- Exactly 30 delivery orders; each needs 1–5 capacity units and pays at
  most 8–28 points (its price ceiling).
- Each bot starts each playing with 24 capacity units.
- Both bots see size, ceiling and their own remaining capacity, then
  submit one hidden integer bid, or pass.
- A bid is valid only above the bot's cost (3 points per capacity unit),
  at most the ceiling, with enough capacity left.
- The lowest valid bid wins. Equal bids: **Seat A has priority**
  (fixed, and shown on screen). No valid bid: nobody gets the parcel.
- The winner spends the capacity and earns bid − cost.
- The same 30 orders are played twice with seats swapped; the higher
  total score wins the duel, equal totals draw.

## Screens

1. **Arena / live duel** — pick bot A, bot B and a seed; play, pause,
   step forward and back, finish, speed 1×/2×/4×. Each order runs the
   full drama: sealed cards + countdown → reveal clash → parcel opens
   to the winner, score count-up, capacity drain → celebration/slump.
2. **Replay** — open any finished duel from its seed (seed + log hash
   in 48px type) and step through every order with the reason it was
   won or lost.
3. **Leaderboard** — round-robin of all six built-in bots on five
   seeds, podium plus wins/draws/losses, league points (3/1/0) and
   average score.
4. **Version comparison** — TAKTIK v1 vs TAKTIK v2 against the same
   three opponents on the same seeds, with every changed order listed.
5. **Developer** — the bot interface, plus JSON export/import of a full
   duel log. Import re-runs the seed and verifies the hash; a tampered
   or foreign log is rejected with a plain-language error.

Sound is procedural WebAudio (bid lock, countdown, reveal clash, win/
lose stingers, crowd bed), starts after your first click, and mutes
from the header.

## Built-in bots

SPRINT (bids low, wins volume), MARGE (bids for margin), TAKTIK v1
(adapts to capacity + orders left), TAKTIK v2 (guards big orders,
prices per unit), ZUFALL-FIX (seeded pseudo-random), SPARSAM (hoards
capacity for fat ceilings). All deterministic.

## Add your own bot

A bot is a JavaScript object with one function:

```js
const myBot = {
  id: "my-bot", name: "MY BOT", tagline: "cheap and cheerful",
  color: "#ffd23f", dark: "#8a6a00", accessory: "fin",
  bid(view) {
    // view: { order: {index, size, ceiling, cost}, orderIndex,
    //   ordersLeft, capacityLeft, opponentCapacityLeft,
    //   myScore, opponentScore, seat, playing, random() }
    if (view.capacityLeft < view.order.size) return null; // pass
    return view.order.cost + 2;
  },
};
```

Add it to `BOTS` in `game/src/reference-bots.js` and it appears in the
arena pickers and the leaderboard. `view.random()` is seeded, so a bot
that uses it still replays identically.

## Determinism + tests

Same seed + same bots = same 60-order log and same hash, always.
`node tests/engine.test.mjs` proves it over 150 duels, checks the kit
rules on every entry, round-trips export/import, and shows a real
version-comparison difference. `tests/playtest.mjs` drives the real
page headlessly (play/step/back/finish, all tabs, import error + ok).

## Layout

- `game/` — the app (plain HTML/CSS/JS modules, opens as-is)
- `game/src/duel-engine.js` — rules, seeded orders, hash, round-robin, compare
- `game/src/reference-bots.js` — the six built-in bots
- `game/src/arena-stage.js` — layered mechanical bots, crowd, parcel, particles
- `game/src/arena-sound.js` — procedural WebAudio
- `game/src/log-export-import.js` — developer export/import + interface doc
- `BLUEPRINT.md` — measured stage/bot/card sizes and phase timings
- `main.ts` — writes `game/`, `screenshots/` and `dossier.json` to `/output`

MIT licensed. Original work; no third-party assets or libraries.
