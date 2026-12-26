// Puts everything in one file: node build.js -> docs/index.html
const fs = require('fs'), r = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const parts = { STYLE: 'src/style.css', PEER: 'src/peerjs.min.js', RULES: 'src/ludo-rules.js', LUDO: 'src/ludo.js', GRIDS: 'src/grids.js', APP: 'src/app.js' };
let html = r('src/page.html');
for (const [k, f] of Object.entries(parts)) html = html.replace(`/*${k}*/`, () => r(f).replace(/\/\/# sourceMappingURL.*/, ''));
fs.mkdirSync(__dirname + '/docs', { recursive: true }); fs.writeFileSync(__dirname + '/docs/index.html', html);
