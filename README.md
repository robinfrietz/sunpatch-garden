# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/robinfrietz/sunpatch-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/robinfrietz/sunpatch-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete browser gardening game: sow, water, compost, harvest and sell
across a full year of four seasons. Twenty-four raised beds, five crops with
their own growth schedules, thirst and prices, soil moisture and fertility
that carry over from day to day, daily weather, a coin economy, levels that
unlock new crops, and a year-end score. All plants are drawn procedurally on
canvas at five growth stages (seed, sprout, young, mature, ready), with
procedural WebAudio sounds. No network requests, no libraries — plain HTML,
CSS and ES modules.

## How to play

1. Pick a seed in the sidebar (or keys **Q W E R T**) and click a bed to sow.
2. Switch to the watering can (**1**) and click beds to water them — dark soil
   is damp soil. Plants only grow overnight if they are watered enough, and
   three dry days in a row will wilt them.
3. Compost (**4**) restores soil fertility; harvesting slowly depletes it.
4. When a crop shows a gold **!** badge it is ready: harvest it (**3**), then
   sell the basket (**V**) for coins. Crops sold in their favourite season
   fetch +25%.
5. Press **Sleep / N** to end the day. Read the nightly summary, adapt to the
   weather, and plan around the season: carrots and strawberries love spring,
   tomatoes and sunflowers summer, pumpkins autumn.
6. Level up to unlock strawberry (Lv2), pumpkin (Lv3) and sunflower (Lv4).
   After Winter day 28 the year ends with a final score.

## Controls

| Input | Action |
| --- | --- |
| Mouse click on a bed | Use the active tool |
| **1–5** | Watering can / sow / harvest / compost / clear |
| **Q W E R T** | Select carrot / tomato / strawberry / pumpkin / sunflower seed |
| **Space** | Context action: harvest if ready, otherwise water |
| **B** | Buy one seed of the selected crop |
| **V** | Sell the whole harvest basket |
| **N** | Sleep — next day |
| **Arrow keys** | Move the bed selection |
| **M** | Mute / unmute |

## Run locally

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Screenshot states are deterministic: append `?shot=start&seed=1`,
`?shot=play&seed=1` or `?shot=end&seed=1` to the URL.

## Project layout

- `game/index.html` — page shell
- `game/src/config.js` — seasons, weather, layout and tuning constants
- `game/src/crops.js` — the five crops: schedules, thirst, prices, affinity
- `game/src/world.js` — simulation: plots, calendar, economy, day flow
- `game/src/render.js` — canvas drawing: beds, plants, can, sidebar, modals
- `game/src/input.js` — mouse and keyboard handling
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — make.fun entry point that writes `dossier.json`
- `serve.ts` — tiny local static server
