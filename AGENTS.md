# The Last Desk

A 3D mini game in three.js by QuantumFlare AI (quantumflare.ai). `README.md` says how to play and build it.

## Build and test
- `npm ci`, then `node tools/build.mjs` makes `play/the-last-desk.html`: one file, opens with a double click. New textures go in its `tex` map.
- `node tools/build.mjs --web <site>/public/games/the-last-desk` makes the website version: `index.html`, `credits.txt` and `files/` with a hash in each name. `tools/slim.mjs` makes the models smaller in both versions.
- Rules without graphics: `node tools/test/balance.mjs` (samurai, after changing `src/fight.js`), `node tools/test/scenes.mjs` (the other four, after changing `src/rules.js`).
- In real Chrome with a graphics card, pictures go to `.t/` (look at them full size): `scene.cjs <desk|samurai|arena|space|last> <intro|play|end>` one scene; `look.cjs <name>` single moments; `through.cjs` the whole game from Start to the end card; `keys.cjs <scene>` real keys and mouse; `play.cjs sizes 1024x768` window sizes; `play.cjs link` the logo; `speed.cjs` alone. The path to Chrome is in `tools/test/lib.cjs`. Set `GAME_URL` to test a website build.
- Phones: `phone.cjs pics 844x340` every scene and menu on that screen, with a list of overlaps; `phone.cjs touch <scene>` real fingers; `phone.cjs sound <iphone|old|android>` sound with the browser's own rules (only a tap may start it); `phone.cjs install <iphone|android>` the Home Screen button and its steps (set `GAME_URL`: it is only in the website version). `PHONE=1` before any other browser test runs it on a phone screen. These imitate a phone's screen and fingers, not its speed or Safari.
- `tools/aide`, `tools/props` and `tools/audio` hold the Blender and sound scripts that made `assets/`. Their large source files are not in this repository (see README), so work with the finished files in `assets/`.

## Code
`src/main.js` is the engine: loading, one scene at a time, keys, pause, menu, totals. Five scene files with the same shape (`enter` opening, `begin` play, `frame`, then `g.finish()`, `g.next()` or `g.lose()`): `desk.js`, `samurai.js`, `arena.js`, `space.js`, `last.js`; each has its own THREE.Scene, and Aide and the giant move between them. Rules only: `fight.js`, `rules.js`. Shared: `kit.js` (sheets, storms, skies, lights), `deskworld.js` (desk at night and in the morning), `backlog.js` the giant, `hero.js` Aide, `world.js` samurai field and the air colour (`setAir`), `fx.js`, `sound.js`, `ui.js`, `touch.js` (thumb stick and buttons, which press the same keys as a keyboard; a scene's `thumbs()` can change them), `install.js` (the Home Screen button; keep it the same as in Kabus, our other game), `cine.js` (samurai opening and finish). Aide and the giant face +Z; Y is up. Film (x, y, z) is three (x, z, -y): use `V()`.

## Rules
- Do not redraw the mascot Aide, make a new one with an image model, or change its face. The face shapes in `aide.glb` are fine.
- Logo: do not change colours, shape or proportions; keep clear space of at least the mark's height. The game shows the mark alone with quantumflare.ai, top left, in every scene (`#brand` in `src/index.html`; not clickable during play). The end card shows the full logo on cream.
- No blood, no people, weapons only ever hit paper. No words or panels over Aide.
- No invented customers, quotes or numbers; no other companies' names or logos; no real names or emails; no AI model names on screen, except the music credit "Music generated with AI, using MiniMax-Music3" on the title screen and end card (keep it).
- Do not copy other games' or films' characters, ships or names.
- Only assets with a clear licence. Put them in `src/credits.txt`, which goes into every build.
- Sword grip: the hand closes on the handle just below the guard, never on the blade.
- This repository is public: no keys, private notes, personal names, emails or paths from anyone's computer.
