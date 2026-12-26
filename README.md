# The Last Desk

A 3D mini game that runs in the browser, contributed by [quantumflare.ai](https://quantumflare.ai).

![Aide faces the Backlog, a giant made of unread pages, in the rain](assets/img/cover.jpg)

11:59 pm. One desk, one small assistant, and every unread page in the office is getting up. Help Aide through five scenes: the desk, a sword fight in the rain, an arena, space, and the last blow.

**Play:** https://quantumflare.ai/games/the-last-desk (computer, phone or tablet)

## Build it

You need Node.js 20 or later.

```bash
npm ci
npm run build
```

Then open `play/the-last-desk.html` with a double click. Everything is inside that one file.

`node tools/build.mjs --web <site>/public/games/the-last-desk` makes the version for a website, to be served at `/games/the-last-desk/`.

## Controls

| Scene | Keys |
| --- | --- |
| The desk | W A S D, Space to jump, Shift to roll |
| The samurai field | W A S D, left click to cut, right click to block, Space to roll |
| The arena | A S D for the shields, Space to leap |
| Space | Mouse or W A S D, hold left click to fire, Space for a barrel roll |
| The last blow | Mouse or W A S D, Space to roll |

P or Esc pauses, M mutes.

On a phone or tablet, hold it sideways: a thumb stick on the left, buttons on the right. To get it on the Home Screen, where it opens in full screen, use the button next to Start: "Install the game" on Android (when Chrome offers it), or "Get full screen" on an iPhone, which shows the steps.

## Work on it

[AGENTS.md](AGENTS.md) explains the code, the tests and the rules for the art. `npm test` plays the game's rules many times without graphics. The tests in `tools/test/*.cjs` need Chrome and a graphics card; they were only run on Windows.

The scripts that made the models and sounds are in `tools/`, but their large source files are not: Aide's Blender file and original artwork, the Poly Haven downloads and the full music tracks. The finished files in `assets/` are all you need to build and change the game.

## Licence

The code is MIT. The QuantumFlare AI name and logo, the character Aide and the story are not open. See [LICENSE-ASSETS.md](LICENSE-ASSETS.md) and the [credits](src/credits.txt).
