// Puts everything in one file: node build.js -> docs/index.html, plus the Home Screen apps in docs/app and docs/sw.js
const fs = require('fs'), vm = require('vm'), r = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const games = ['chain-rules', 'chain', 'liar-rules', 'liar', 'duel-rules', 'duel', 'words', 'impostor-rules', 'impostor'];   // in the order they show on the site
const parts = { STYLE: ['style.css', 'games.css'], PEER: ['peerjs.min.js'], DOM: ['dom.js', 'art.js'], SCENE: ['scene.js'], TABLE: ['table.js'], GAMES: games.map(g => g + '.js'), APP: ['app.js'] };
const font = [500, 700].map(w => `@font-face{font-family:'Chakra Petch';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`${__dirname}/src/fonts/chakra-petch-${w}.woff2`).toString('base64')}) format('woff2')}\n`).join('');
const read = k => (k === 'STYLE' ? font : '') + parts[k].map(f => r('src/' + f)).join('\n').replace(/\/\/# sourceMappingURL.*/, '');
const write = (f, s) => { f = __dirname + '/docs/' + f; fs.mkdirSync(require('path').dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
let html = r('src/page.html');
for (const k of Object.keys(parts)) html = html.replace(`/*${k}*/`, () => read(k));
write('index.html', html);

// One app for the whole shelf, and one for each game
const list = vm.runInNewContext(['DOM', 'TABLE', 'GAMES'].map(read).join('\n') + '\n;JSON.stringify(GAMES.map(g => ({ id: g.id, name: g.name, tint: g.tint, about: g.blurb, noBots: !!g.noBots })))', { document: {}, window: {}, crypto: globalThis.crypto });
const apps = [{ id: 'shelf', name: 'Game Shelf', tint: '#00e5ff', about: 'Every game in one app.', shelf: true }, ...JSON.parse(list)], files = ['./'];
const safe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
for (const a of apps) {
  const root = a.shelf ? '../' : '../../', dir = a.shelf ? 'app/' : `app/${a.id}/`, start = a.shelf ? './' : './?game=' + a.id;
  const offline = a.shelf ? 'Games that have bots still work on your own. Playing with friends needs every phone to be online, even in the same room.'
    : a.noBots ? 'This game has no bots, so it needs friends, and every phone has to be online, even in the same room.' : 'You can still play against bots. Playing with friends needs every phone to be online, even in the same room.';
  const others = apps.filter(b => b !== a).map(b => `<a href="${root}app/${b.shelf ? '' : b.id + '/'}"><img src="${root}icons/${b.id}-180.png" alt="">${safe(b.name)}</a>`).join('');
  const fill = { id: a.id, name: safe(a.name), about: safe(a.about), tint: a.tint, root, start, offline, others };
  write(dir + 'index.html', r('src/install.html').replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]).replace('/*STYLE*/', () => font + r('src/style.css')));
  write(`app/${a.id}.webmanifest`, JSON.stringify({ id: '/game-shelf/app/' + a.id, name: a.name, short_name: a.name, description: a.about, start_url: '../' + start.slice(2), scope: '../', display: 'standalone', background_color: '#07070b', theme_color: '#07070b',
    icons: [180, 512].map(n => ({ src: `../icons/${a.id}-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }, null, 1));
  files.push(dir, `app/${a.id}.webmanifest`, `icons/${a.id}-180.png`);
}
write('sw.js', r('src/sw.js').replace('/*FILES*/[]', JSON.stringify(files)));
