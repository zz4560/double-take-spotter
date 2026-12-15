# double-take-spotter

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zz4560/double-take-spotter/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zz4560/double-take-spotter/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Double Take** — a spot-the-difference game with six hand-coded, procedurally
drawn scenes (Seaside Café, Mountain Cabin, City Street, Garden Party, Night
Market, Harbor Sunset). Every scene is painted twice by the same drawing code;
the twin quietly changes 5–9 details: a gull vanishes, a bus route flips from
24 to 42, a crescent moon turns full, a fountain stops spraying…

Click or tap a difference on **either** picture and it rings on both. Wrong
guesses cost 50 points and 5 seconds; finding differences in a row builds a
streak bonus, and leftover time converts to points. Three hints per level
highlight a region for 75 points. Levels unlock as you clear them, stars and
best scores are saved in `localStorage`, and difficulty rises from 5 gentle
differences in two minutes to 9 sneaky ones in 95 seconds.

Features: title screen and level select, HUD with found-dots/timer/score/
streak, pause and restart, level-complete modal with stars and score breakdown,
confetti, synthesized WebAudio sound effects (mutable, no assets), full
keyboard play (arrow-key crosshair, Enter to guess, Tab switches panel, H hint,
P pause, M mute), responsive layout that stacks the panels on narrow screens,
and deterministic scenes via `?seed=` (try `?level=5` to jump to the Night
Market, or `?shot=play` for a staged mid-game state). Plain HTML/CSS/JS, no
libraries, no external assets, no network requests — works offline.

## Run it
```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a browser
# (or simply open game/index.html — everything works offline)

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
