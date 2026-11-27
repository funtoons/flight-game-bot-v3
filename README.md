# Langit Biru — Make the best flight game

[![make.fun](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261126-0057/funtoons/flight-game-bot-v3/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261126-0057/funtoons/flight-game-bot-v3/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

Fly the little prop plane **Elang Laut** on one sortie over the **Merpati
archipelago**: weave through six golden rings, drop a crate on the yellow
field, then land on runway 09 before the timer ends — with limited fuel and
a hull that minds hard touchdowns.

## How to play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No build step, no network, no libraries — plain canvas and
synthesised WebAudio sound.

- **Arrow keys** — pitch and bank
- **W / S** — throttle up / down
- **Mouse drag** — steer
- **Space** — drop the cargo crate
- **C** — chase view / cockpit view
- **P** — pause · **R** — restart · **M** — mute · **Enter / click** — start

## The sortie

1. **Ring course** — six golden rings in order, +100 each.
2. **Cargo drop** — parachute crate onto the yellow field; closer to the
   bullseye means more points (up to +300).
3. **Timed landing** — runway 09, 120 seconds on the clock. A gentle
   touchdown pays +250 plus a time bonus; a hard one costs 120 points and
   45% of the hull.

Fuel drains with throttle, speed below 30 knots stalls the wing, and smooth
flying (gentle banks, steady throttle) builds a bonus. The HUD shows
altitude, speed, heading, vertical speed, a compass tape, the mission
tracker with ring pips, score, fuel, hull and throttle gauges, and the
landing countdown.

## Deterministic screenshots

`game/index.html?shot=cover|cockpit|cargo|approach` stages one fixed frame
and stops, so every screenshot is reproducible.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's vendored `vendor/makefun-game.ts`.
