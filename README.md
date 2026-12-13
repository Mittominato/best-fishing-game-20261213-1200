# 🏮 Lantern Lake — One Good Day of Fishing

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Mittominato/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Mittominato/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200/leaderboard)

Cast from a lantern-lit dock at dawn, fight whatever bites, write every
catch in the day logbook, sell the basket at the dock shop, and spend
the coins on better rods, stronger line, shinier lures — and a boat to
the deep channel, where the Old Lantern Leviathan is waiting.

![A Captain Whisker leaping on a tight line at dusk](screenshots/1-captain-whisker-fight.jpg)

## How to play

Open `game/index.html` in any desktop browser. No build, no network,
no dependencies — the lake, the fish and every sound are drawn and
synthesized in code.

1. **Cast** — hold `SPACE` (or press-and-hold the lake) and release in
   the green band of the power meter. A perfect cast lands over deep
   water where rarer fish circle.
2. **Wait** — fish shadows gather around your bobber. Little dips are
   nibbles; wait for the splash and the **BITE!** prompt.
3. **Hook** — press `SPACE` fast. Rare fish give you less time; shiny
   lures buy patience.
4. **Fight** — hold `SPACE` to reel, let go to ease line tension. When
   the fish **surges**, reeling winds tension into the red and the line
   snaps. Land it before it drags all the line out.
5. **Sell & upgrade** — the shop (`B`) buys your basket, sells gear and
   bait, and unlocks new spots. Fill the villager's daily order for a
   bonus on top of the fish's price.

Keys: `SPACE` cast / hook / reel · `B` shop · `L` logbook · `A` album ·
`H` help · `M` mute · `1`–`4` change spot · `Esc` close panel.
Mouse and touch work too: press-and-hold the lake.

## What's in the lake

- **24 species** across five rarity tiers, each with its own colours,
  silhouette, weight range, price and fight strength — from the Sunny
  Minnow to the Dawn Queen Koi and the Old Lantern Leviathan.
- **4 fishing spots** with different fish tables: Lantern Dock, Whisper
  Reeds, the Waterfall Pool and the Deep Channel (the last two unlock
  with coins).
- **A full day cycle**, 06:00–22:00: dawn gold, midday glitter, dusk,
  then lantern night with fireflies — and rarer fish after dark.
  Weather is dealt per day; rain makes everything bite.
- **A day logbook** recording every catch with time, weight, spot and
  worth, plus the running answer to "what was today worth?"
- **A shop and economy**: sell the basket, complete villager orders,
  upgrade rod / line / lure / basket through five levels each, stock
  four baits, unlock spots.
- **A species album** with silhouettes and habitat hints for the fish
  you have not met yet, personal-best tracking, and a saved game
  (coins, gear, album) in `localStorage`.
- **Synthesized audio**: lapping water, bobber plops, bite alarms,
  reel clicks, splashes, coin chimes and a catch fanfare — WebAudio
  oscillators and filtered noise, zero audio files.

## Screenshots

| | |
|---|---|
| ![Day logbook](screenshots/2-day-logbook.jpg) | ![Dock shop](screenshots/3-dock-shop.jpg) |
| ![Dawn at the Waterfall Pool](screenshots/4-waterfall-dawn.jpg) | The logbook prices the day, the shop spends it, and dawn at the falls starts the next one. |

## Source layout

The game is split into single-job modules under `game/js/`:

| File | Job |
|---|---|
| `fish-catalog.js` | The 24 species, 4 spots, rarity rolls, weights, prices |
| `cast-and-reel.js` | Power meter, cast quality, bite timing, the tension fight |
| `economy-and-shop.js` | Upgrade tracks, baits, villager orders, sale receipts |
| `day-log.js` | Catch records, day totals, the clock, weather, save/load |
| `water-scene.js` | All canvas art: sky, hills, water, dock, angler, fish portraits |
| `panels-and-cards.js` | Shop, logbook, album, catch card and day summary DOM |
| `audio-synth.js` | WebAudio water, plops, splashes, fanfares |
| `game-loop.js` | State, input, frame loop, staged screenshot states |

Pure-logic modules (`fish-catalog`, `cast-and-reel`, `economy-and-shop`,
`day-log`) have no DOM access and are exercised headlessly by
`tests/sanity-test.mjs`:

```sh
node tests/sanity-test.mjs
```

## Building the make.fun entry

```sh
node main.ts
```

This copies `game/` and `screenshots/` to `/output` (override with
`MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` via the kit
library in `vendor/makefun-game.ts`. Output is deterministic: running
twice from different working directories produces byte-identical files.

## Licence

MIT — see [LICENSE](LICENSE). All art, names and sounds are original
and generated in code; there are no external assets.
