# Turkey Run — The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/competitions/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/melatim80186/makefun-turkey-run-game-01/rank.svg)](https://make.fun/competitions/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/melatim80186/makefun-turkey-run-game-01/reward.svg)](https://make.fun/competitions/turkey-run-game-01)

Giblet the turkey is tonight's dinner — unless he outruns Farmer Jed. A complete,
original turkey escape game for make.fun's **turkey-run-game-01** bounty ($250, top 20 share it).

**6 systems · 3 stages · 1200 m to freedom**

- **Farmer chase AI** — Farmer Jed patrols, gets suspicious, chases, and searches your last seen spot. An alert meter shows how close you are to being caught.
- **Stamina + dash** — Space/Shift dashes through danger (brief invulnerability), draining stamina that regens as you run.
- **Hiding** — press E near a haystack to hide; the farmer loses your trail while your alert decays.
- **Hazards** — fences to slip through, mud puddles that slow you, glowing ovens and falling + rolling carving knives in the Kitchen.
- **Pickups + combos** — corn chains into x2–x5 combos, pumpkin pie refills stamina, a golden feather grants a one-hit shield.
- **Score / distance / lives** — run 1200 m through the Farmyard, the Cornfield and the Kitchen to reach the woods. 3 lives, near-miss bonuses, best escape saved.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts` then http://localhost:8080).
No build step, no network requests, no libraries — plain static files.

- **Arrows / WASD** — run · **Mouse** (hold) — steer · **Space** — dash
- **E** — hide in a haystack · **P** — pause · **M** — mute · **R** — restart

Synthesised WebAudio sound effects (gobbles, dash whoosh, alarm sting, win jingle) — no audio files.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded RNG (repeatable screenshot scenes)
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — keyboard + mouse + touch
- `game/src/world.js` — rules: turkey, farmer AI, stages, hazards, pickups, scoring
- `game/src/render.js` — all canvas drawing: farm, cornfield, kitchen, HUD, screens
- `game/src/shots.js` — deterministic autopilot that stages the screenshots
- `game/src/main.js` — fixed-step loop and screen state machine
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — real renders of the game's own code: title, gameplay, kitchen, caught ending

## License

MIT — see [LICENSE](LICENSE).
