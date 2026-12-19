# makefun-skyward-courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/liusdg/makefun-skyward-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/liusdg/makefun-skyward-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Skyward Courier is an original browser flight game: fly a small courier plane through three
mountain gates, watch fuel and hull, then line up for a runway landing. It is pure static HTML,
CSS-free canvas drawing and ES modules — no network request and no third-party game engine.

The chase view shows procedural ridges, a river, lit aircraft instruments, a copper-blue sky and
a target ring ahead. Steering uses A/D or the mouse, climb and dive W/S, throttle Shift/Q, and P
pauses. Every screenshot in `screenshots/` was rendered by the game itself in Edge.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Serve `game/` with any static HTTP server and open `game/index.html` in a desktop browser.

## Play

Press Space or click to launch. Clear all three gates, then touch down on the runway aligned,
slow and level. Gate misses cost hull; smooth gate lines refill some fuel.

---

<sub>Entered on [make.fun](https://make.fun/?ref=skyward-courier&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
