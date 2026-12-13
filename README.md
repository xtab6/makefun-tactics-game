# makefun-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xtab6/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xtab6/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — a complete turn-based tactics game that plays offline in a desktop browser from its own static files. Four heroes hold the Emberfall ridge against the ash fiends: move on a grid, preview your damage, spend abilities, and end the enemy force — or lose them all.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests, keyboard + mouse.

## How it plays

- **Grid tactics**: 12×9 battlefield with plains, forest (+evade), hills (costly to cross) and impassable lava.
- **Four heroes, four jobs**: Vanguard (sword + shield wall), Ranger (longbow + double shot), Embermage (fireball splash), Cleric (mend + ward).
- **Turn order bar**: every unit acts in speed order; the banner shows whose turn it is.
- **Enemy AI**: hounds close in, archers keep their distance, the Ash Brute hunts your weakest hero.
- **A map that ends**: victory when every fiend falls, defeat when the last hero falls.
- **Feedback**: damage preview on hover, floating damage numbers, hit/miss reasons in the combat log.

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` — one file per job: config, state, pathfinding, combat, enemy AI, rendering, input, main loop, screenshot poses.
- `screenshots/` — real renders of the game running in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dying&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
