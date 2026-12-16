# Reef Twins — Coral Cove

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lebahclipper/spot-the-difference-game-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lebahclipper/spot-the-difference-game-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference dive built for the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

Two coral reefs that look the same… almost. Click every difference in either
panel before your air runs out — wrong clicks cost 8 seconds, and hints hide
in bottles.

## The dive

- **3 reefs, rising difficulty** — Shallow Lagoon (7 differences), Coral
  Garden (8), Twilight Trench (10), each procedurally grown from a seed.
- **Fair-but-sneaky differences** — creatures gone or arrived, colours swapped,
  sizes changed, swimmers turned around, a chest lid or a pearl missing.
- **Gold rings with check badges** mirrored on both panels, a big
  "differences left" counter with progress dots, combo scoring, an air gauge
  that turns red, and limited hints.
- **Mouse or keyboard** — click either panel, or glide the magnifier with the
  arrow keys and mark with Enter. `H` hint, `P` pause, `M` mute, `R` restart.
- **Fully offline** — static files under `game/`, procedural canvas art and
  WebAudio blips, no network requests, no libraries.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Deterministic frames for screenshots: `?seed=20261216&shot=start|play|play2|end`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
