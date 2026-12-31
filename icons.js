// Draws the Home Screen icons from the neon signs in src/art.js: npm i playwright, then node icons.js
const { chromium } = require('playwright'), fs = require('fs'), r = f => fs.readFileSync(__dirname + '/src/' + f, 'utf8');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), p = await b.newPage();
  const font = fs.readFileSync(__dirname + '/src/fonts/chakra-petch-700.woff2').toString('base64');
  await p.setContent(`<style>@font-face{font-family:'Chakra Petch';font-weight:700;src:url(data:font/woff2;base64,${font})}*{margin:0}
    body{width:100vw;height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,#1d1d33,#07070b 72%);font-family:'Chakra Petch'}svg{width:86vw;height:auto}</style><div></div>`);
  await p.addScriptTag({ content: r('dom.js') + r('art.js') + ';window.ART=ART' }); await p.evaluate(() => document.fonts.load("700 20px 'Chakra Petch'"));
  fs.mkdirSync(__dirname + '/docs/icons', { recursive: true });
  for (const id of await p.evaluate(() => Object.keys(ART))) for (const n of [180, 512]) {
    await p.setViewportSize({ width: n, height: n }); await p.evaluate(([id, n]) => { document.querySelector('div').innerHTML = ART[id].s; document.querySelector('svg').style.zoom = 1; }, [id, n]);
    await p.screenshot({ path: `${__dirname}/docs/icons/${id}-${n}.png` });
  }
  await b.close();
})();
