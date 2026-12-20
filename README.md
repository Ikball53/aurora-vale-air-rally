# Aurora Vale Air Rally

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Ikball53/aurora-vale-air-rally/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Ikball53/aurora-vale-air-rally/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Twelve glowing gates down the Serin river valley at last light, in the
twin-jet AV-9 Kestrel — then grease the landing on runway 04 at Port Lumen.
A complete flight game in plain canvas: chase and glass-cockpit views over
patchwork fields, pine ridges, lit towns and snow peaks; pitch, roll,
throttle and afterburner; fuel, a rally clock, crosswind gusts, combo
scoring for dead-centre gates, three times of day, and a real landing to
finish. No network, no libraries, sound drawn from WebAudio.

## Fly it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
python3 -m http.server -d game 8080
```

Arrows / WASD fly · drag the mouse to steer · Shift/Ctrl throttle ·
Space afterburner · C cockpit · P pause · M mute · R restart.
Missions: Golden Hour Run, Morning Mail, Twilight Final.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit library in `vendor/makefun-game.ts`.
The vale lives in `game/src/vale-world.js`, the Kestrel, cockpit and HUD in
`game/src/aircraft-and-hud.js`, and the flight model, rally rules and sound
in `game/src/flight-sim.js`.
