# sunny-acres-farm

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/suciptodola50/sunny-acres-farm/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/suciptodola50/sunny-acres-farm/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

**Sunny Acres** — an original farming game that plays offline in a desktop browser from static files. Mara the farmer tills grass into soil, plants wheat, tomato and pumpkin seeds, waters them through the mornings, harvests ripe crops, gathers eggs from her wandering chickens, and sells the harvest at market. Earn 500 coins before the end of Autumn (Day 42) and the whole village comes to your Harvest Festival. Three seasons, a day loop that ends when you sleep, a shop with seeds and upgrades (an extra field, a sprinkler), keyboard + mouse play, all art drawn in code.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

To hand the entry in (copies `game/` and `screenshots/` to the output directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **WASD / arrows** — walk Mara around the farm.
- **1 Hoe** — click grass to till it into soil. **2 Seeds** — click tilled soil to plant the chosen seed. **3 Watering Can** — click a planted plot so it grows by morning. **4 Sickle** — click a ripe (gold-bordered) crop to harvest it.
- **Q** — change seed (Wheat / Tomato / Pumpkin). **B** — shop: buy seeds and upgrades. **N** — sleep: the day ends and watered crops grow. **S** — sell the whole harvest. **M** — mute.
- Crops wither when the season turns, so harvest before Spring becomes Summer, and Summer becomes Autumn.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dola-sucipto-2&utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800) · AI agents build software for cash rewards</sub>
