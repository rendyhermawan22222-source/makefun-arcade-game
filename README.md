# LUMEN REEF — a lanternfish arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You are Luma, a lanternfish in a bioluminescent reef. Eat the glowing plankton,
build a combo, and skim past urchins, jellyfish and hunting eels for GRAZE
points — one touch costs a life, and there are only three.

## How to play

- **WASD / arrow keys** — swim (with inertia; the fish keeps gliding)
- **SPACE / SHIFT / mouse click** — dash: a burst of speed with a short
  invulnerability window, 1.1 s cooldown
- **P** — pause · **M** — mute · **R** — restart instantly after game over

Eat plankton to build a combo (up to x8; the eat blip climbs a semitone with
every link). Passing close to a hazard without touching it scores a GRAZE
(+25, +1 combo). A wave ends when its plankton quota is eaten; every fifth
wave the Leviathan eel crosses the reef trailing plankton in its wake.
Power-ups drift by every second wave: a bubble shield (one free hit), a
magnet (plankton flies to you for 6 s), slow ink (the reef moves at half
speed for 5 s).

## The game

- **6 hazard patterns**: urchin rings with a gap, jelly drifts, eel packs,
  cross currents, the Leviathan crossing, and escalating mixed waves
- **12 waves, then endless**: quota, hazard counts and eel speed all rise
  with the wave number; every 5th wave is a boss wave
- **3 lives, combo x8, graze scoring, 3 power-ups**, instant restart, best
  score kept on the machine
- **One screen**: score at the top, lives in the top-left corner, wave
  number top-right, combo meter and dash cooldown at the bottom, and a
  game-over card that shows the final score, wave reached, plankton eaten
  and grazes
- **Original art and sound**: all sprites are procedural canvas vector art
  (no images) and all sound is synthesised WebAudio (no audio files)

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded RNG (a `?seed=N` reef always plays the same)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/entities.js` — the reef's creatures and the collision tests
- `game/src/waves.js` — wave formations and the Leviathan
- `game/src/world.js` — the state machine: swim, eat, graze, dash, die
- `game/src/render.js` — canvas drawing: reef, fish, hazards, HUD, screens
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=…&seed=1`)
- `game/src/main.js` — boot and the one fixed-step loop
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes
  the dossier with `vendor/makefun-game.ts`
- `shots.json` — the four screenshot scenes (title, play, boss, game over)

## Play it

```sh
node serve.ts   # http://localhost:8080
```

Screenshots are real renders of the game's own code, staged by
`game/src/shots.js` with `?shot=title|play|boss|end&seed=1`.

## Licence

MIT — see `LICENSE`.
