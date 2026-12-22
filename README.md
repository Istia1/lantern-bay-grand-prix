# lantern-bay-grand-prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Istia1/lantern-bay-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Istia1/lantern-bay-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Lantern Bay Grand Prix** — an original pseudo-3D kart racer at sunset.
Eight karts, three laps around a lantern-lit bay circuit, and you start
8th on the grid. Drift the bends to charge a mini-turbo, smash item
crates for a chili turbo, bubble shield, slip peel or seeker sprocket,
find the green-lantern shortcut cut inside the hairpin, and cross the
finish first.

![Lantern Bay Grand Prix](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
visit http://localhost:8124). No build step, no network requests, every
sound synthesized with WebAudio.

| Action | Keys |
| --- | --- |
| Drive | ↑ ↓ ← → or W A S D |
| Drift (hold in bends, release for mini-turbo) | SHIFT |
| Use item | SPACE or E |
| Respawn on track | R |
| Pause | P or ESC |
| Mute | M |
| Start / race again | ENTER or click |

Touch controls appear on small screens. Hold GAS during the countdown
for a perfect-start boost.

## What's in the race

- **7 named rivals** (Zara, Milo, Kiko, Bram, Suki, Otto, Pip) with
  distinct karts, racing lines, item use and fair rubber-banding —
  speed only, never teleporting.
- **Fair comeback items**: leaders mostly roll shields and peels, the
  back of the pack rolls chili turbos and seeker sprockets. A hit spins
  a kart exactly once, then grants brief immunity; a bubble shield
  blocks one hit.
- **Drift with intent**: hold SHIFT while steering to yaw the kart and
  charge a mini-turbo; release at the orange zone to fire it.
- **A shortcut worth finding**: the gravel lantern cut inside the left
  bend is genuinely shorter, marked by green lanterns.
- **Complete race flow**: title card, grid countdown with start lights,
  lap counter, live position and standings, track progress ribbon,
  item slot, speedometer, final-lap call, finish podium with gaps and
  your lap times, then race again.
- **Wrong-way warning**, off-road drag, wall scrapes, kart-to-kart
  bumps and a respawn key — no softlocks.

## Structure

`game/src/` is split by job: `track.js` (circuit geometry),
`kart-physics.js` (player handling and drift), `ai-drivers.js`
(rivals), `items.js` (fair item rolls and projectiles),
`race-state.js` (countdown, laps, positions, finish), `renderer.js`
(pseudo-3D projection), `kart-art.js`, `scenery.js`, `item-art.js`,
`hud.js`, `audio.js` and `input.js`. `main.ts` hands the game in by
copying `game/` and `screenshots/` to the output directory and writing
`dossier.json` with the kit's `buildDossier`.

Entered in the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
MIT licensed.
