// Puts everything in one file: node build.js -> docs/index.html
const fs = require('fs'), r = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const games = ['chain-rules', 'chain', 'liar-rules', 'liar', 'duel-rules', 'duel', 'words', 'impostor-rules', 'impostor'];   // in the order they show on the site
const parts = { STYLE: ['style.css', 'games.css'], PEER: ['peerjs.min.js'], DOM: ['dom.js', 'art.js'], SCENE: ['scene.js'], TABLE: ['table.js'], GAMES: games.map(g => g + '.js'), APP: ['app.js'] };
let html = r('src/page.html');
for (const [k, l] of Object.entries(parts)) html = html.replace(`/*${k}*/`, () => l.map(f => r('src/' + f)).join('\n').replace(/\/\/# sourceMappingURL.*/, ''));
fs.mkdirSync(__dirname + '/docs', { recursive: true }); fs.writeFileSync(__dirname + '/docs/index.html', html);
