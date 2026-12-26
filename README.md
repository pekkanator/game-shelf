# Game Shelf

A static board game website. `docs/index.html` is the whole site in one file, so any static host can serve it.

- `node build.js` puts `src/` together into `docs/index.html`.
- `node rules.test.js` and `node grids.test.js` check the game rules.
- `npm i peer playwright`, then `node e2e.js`, plays full games between several browsers.

## Adding a game

Push an object onto `GAMES` (see `src/grids.js` for short examples) with `create`, `act`, `bot`, `timed`, `status`, `mount` and `cover`. The shelf, lobby, online rooms, bots and win counts then work for it.

## Online rooms

The host's browser runs the game and checks every move. Friends connect to it with PeerJS, using the free public PeerJS server to find each other. The host has to keep the page open.
