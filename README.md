# Emberwild — a tiny survival game

[![Make the best survival game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/evendevil66/survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/evendevil66/survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

Emberwild is a small top-down survival game that runs entirely from static
files — no build step, no network requests, no sound files. You are a hooded
forager on a seeded island clearing. Gather by day, craft before dark, and
outlast the night, when shadow wolves hunt.

## How to play

- **WASD / arrow keys** — move. **Shift** sprints and drains hunger faster.
- **Mouse + click (or Space)** — swing the axe: chop trees, mine rocks, pick
  berries and fibre, and fight wolves and slimes.
- **C** — crafting: a campfire (light that scares wolves and heals you
  nearby), a torch (portable light), a stone axe (faster chopping, harder
  hits), a wooden wall (blocks wolves), a bandage (heals 30 health), a spike
  trap (wolves that step on it take damage), and cooked meat (cook meat at a
  lit campfire to restore 40 hunger and 15 health).
- **1–6** — select an inventory slot. **E** eats berries or meat from the
  selected slot.
- **P / Esc** — pause. **H** — help. **R** — restart after game over.

## The rhythm

One game day lasts about three minutes: dawn, day, dusk, then a long night.
Nodes regrow slowly, so you have to keep moving. Hunger drains constantly
and faster while sprinting; at zero hunger your health drains too. Health
only comes back near a lit campfire or from a bandage — spending one resource
to save another is the whole game.

Score is 100 per day survived, plus 2 per resource gathered, 15 per enemy
defeated and 10 per item crafted. Wolves hunt at night and keep clear of
campfire light — but a spike trap on their path still bites, and meat cooked
at a campfire feeds you better than raw meat. The game-over screen tells you
what killed you and your best run so far.

## Running it

Serve `game/` from any static server and open `index.html` in a desktop
browser, for example with the kit's `serve.ts` or any plain file server.
Everything the page loads lives under `game/`; there are no external
references.

## Layout

- `game/index.html` — full-viewport canvas and the single module script tag.
- `game/src/config.js` — tuning numbers (speeds, costs, cycle lengths).
- `game/src/random.js` — the seeded generator behind the island.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/world.js` — terrain, resource nodes, regrowth, day/night, weather.
- `game/src/player.js` — movement, the axe swing, health, hunger, stamina.
- `game/src/enemies.js` — wolves and slimes: spawning, lunges, drops.
- `game/src/gather.js` — what a swing takes, floating labels, particles.
- `game/src/craft.js` — recipes, costs, placing campfires and walls.
- `game/src/render.js` — all canvas drawing, including the night lighting.
- `game/src/hud.js` — bars, the sun/moon dial, inventory, menus, screens.
- `game/src/staging.js` — the `?shot=` scenes behind the screenshots.
- `game/src/main.js` — the game loop and the state machine.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `screenshots/` — four renders of the game itself: day, night, crafting,
  game over. The first by name is the cover.

## License

MIT — see [LICENSE](LICENSE).
