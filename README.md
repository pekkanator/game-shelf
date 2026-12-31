# Game Shelf

A static website for playing board and card games with friends, each on their own phone. One person creates a party, and the others join with a five-letter code, a link, or as spectators. Live at https://pekkanator.github.io/game-shelf/

`docs/index.html` is the whole site in one file. GitHub Pages serves it from `main` / `docs`.

- `node build.js` puts `src/` together into `docs/index.html`. Run it before committing.
- `node chain.test.js` checks the Chain Auction rules, scoring and bots.
- `node more.test.js` does the same for Liar's Dice and Black or White, and `node impostor.test.js` for Word Impostor.
- `npm i peer playwright`, then `node e2e.js` (Chain Auction) and `node e2e-more.js` (Liar's Dice and Black or White) and `node e2e-impostor.js`, play whole games between several browsers.

## Files

- `src/app.js`: parties, the lobby, spectators, reconnecting, bots and time limits.
- `src/chain-rules.js`: Chain Auction rules with no screen code. `src/chain.js`: how it looks and plays.
- `src/liar-rules.js`, `src/liar.js`: Liar's Dice, 2 to 10 players. `src/duel-rules.js`, `src/duel.js`: Black or White, 2 players.
- `src/impostor-rules.js`, `src/impostor.js`: Word Impostor, 3 to 14 players, and all its text in three languages. `src/words.js`: its words and hints, one per line, easy to add to.
- `src/table.js`, `src/games.css`: the round table all but Chain Auction share. `src/art.js`: the neon sign for each game.
- `src/dom.js`, `src/scene.js`, `src/style.css`, `src/page.html`: helpers, the front page picture, the look.
- `later/`: Ludo, Four in a Row and Reversi, to come back in the new look. The site they ran in is commit `ece671a`.

## Home Screen apps

`node build.js` also writes an app for the whole shelf and one for each game, so every game gets its own iPhone icon. `docs/app/` lists them, and `docs/app/<id>/` is the page to add to the Home Screen. Its icon opens the site at `?game=<id>`, which shows only that game. `docs/sw.js` keeps a copy on the phone, so the site opens without signal. It always prefers the live version.

- `src/install.html`, `src/sw.js`: the page with the steps, and the offline copy. `src/fonts/`: the typeface (SIL Open Font License), built into the pages.
- `node icons.js` (needs `playwright`) redraws `docs/icons/` from `src/art.js`. Run it after adding a game or changing its sign.
- `node e2e-app.js` checks the icons, the pages, and playing offline.

## Adding a game

Push an object onto `GAMES`, as `src/duel.js` does, add its files to the list in `build.js` and draw its sign in `src/art.js`. It then shows on the front page and in the party. Set `min` and `max` players, `levels` for bot levels, `options` for settings the host can change, `noBots` for games only people can play, and `run` for things only the host may do. The important parts are `create`, `act(state, seat, action)`, `view(state, seat)`, `waiting(state)`, `bot` and `mount`. `view` decides what each seat may see, and spectators are seat -1, so hide private cards there.

## How parties connect

The host's browser runs the game and checks every move. Friends connect to it with PeerJS, using the free public PeerJS server to find each other. Each friend is only sent what their own seat may see. The host's phone holds the full game, so the host has to keep the page open.

When two phones can't reach each other directly, which is common on mobile data, the connection goes through Open Relay, a free shared relay (`ICE` in `src/app.js`). `node e2e-join.js` checks that one bad connection, or the host's phone sleeping, doesn't stop others joining.
