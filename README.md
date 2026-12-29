# Game Shelf

A static website for playing board and card games with friends, each on their own phone. One person creates a party, and the others join with a five-letter code, a link, or as spectators. Live at https://pekkanator.github.io/game-shelf/

`docs/index.html` is the whole site in one file. GitHub Pages serves it from `main` / `docs`.

- `node build.js` puts `src/` together into `docs/index.html`. Run it before committing.
- `node chain.test.js` checks the Chain Auction rules, scoring and bots.
- `node more.test.js` does the same for Liar's Dice and Black or White.
- `npm i peer playwright`, then `node e2e.js` (Chain Auction) and `node e2e-more.js` (the other two), play whole games between several browsers.

## Files

- `src/app.js`: parties, the lobby, spectators, reconnecting, bots and time limits.
- `src/chain-rules.js`: Chain Auction rules with no screen code. `src/chain.js`: how it looks and plays.
- `src/liar-rules.js`, `src/liar.js`: Liar's Dice, 2 to 10 players. `src/duel-rules.js`, `src/duel.js`: Black or White, 2 players.
- `src/table.js`, `src/games.css`: the round table those two share. `src/art.js`: the neon sign for each game.
- `src/dom.js`, `src/scene.js`, `src/style.css`, `src/page.html`: helpers, the front page picture, the look.
- `later/`: Ludo, Four in a Row and Reversi, to come back in the new look. The site they ran in is commit `ece671a`.

## Adding a game

Push an object onto `GAMES`, as `src/duel.js` does, add its files to the list in `build.js` and draw its sign in `src/art.js`. It then shows on the front page and in the party. Set `min` and `max` players, `levels` for bot levels, and `options` for settings the host can change. The important parts are `create`, `act(state, seat, action)`, `view(state, seat)`, `waiting(state)`, `bot` and `mount`. `view` decides what each seat may see, and spectators are seat -1, so hide private cards there.

## How parties connect

The host's browser runs the game and checks every move. Friends connect to it with PeerJS, using the free public PeerJS server to find each other. Each friend is only sent what their own seat may see. The host's phone holds the full game, so the host has to keep the page open.
