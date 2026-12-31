// Checks the Home Screen apps and playing offline: npm i playwright, then node e2e-app.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), A = require('assert');
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' }, base = '/game-shelf/', docs = __dirname + '/docs/';
(async () => {
  let hang = false;
  const server = http.createServer((q, r) => {
    if (hang) return; let f = decodeURIComponent(q.url.split('?')[0]); if (!f.startsWith(base)) { r.statusCode = 404; return r.end(); }
    f = f.slice(base.length); if (!f || f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(docs + f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', types[path.extname(f).slice(1)] || 'text/plain'); r.end(fs.readFileSync(docs + f));
  }).listen(8084, '127.0.0.1');
  const b = await chromium.launch({ executablePath: process.env.CHROME }), url = 'http://localhost:8084' + base, errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await c.addInitScript(() => { window.PACE = .03; }); await c.route(u => !u.href.startsWith('http://localhost:8084'), r => r.abort());
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); p.on('response', r => { if (r.status() > 399) errs.push(r.status() + ' ' + r.url()); });
  const shot = async n => process.env.SHOTS && p.screenshot({ path: process.env.SHOTS + '/' + n + '.png', fullPage: true });
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  A(await p.isVisible('#getapp')); A(!await p.isVisible('#allgames')); await shot('home');
  const ids = await p.evaluate(() => GAMES.map(g => g.id)), names = await p.evaluate(() => GAMES.map(g => g.name));
  for (const id of ['shelf', ...ids]) {
    const at = url + 'app/' + (id === 'shelf' ? '' : id + '/'); await p.goto(at); A(await p.evaluate(() => [...document.images].every(i => i.naturalWidth === 180)), id);
    A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'too wide'); await shot('app-' + id);
    const m = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json(); return { start: new URL(m.start_url, l).href, scope: new URL(m.scope, l).href, icons: await Promise.all(m.icons.map(async i => (await fetch(new URL(i.src, l))).ok)) }; });
    A.deepEqual(m, { start: id === 'shelf' ? url : url + '?game=' + id, scope: url, icons: [true, true] });
    A.equal((await (await p.request.get(await p.evaluate(() => document.querySelector('link[rel=apple-touch-icon]').href))).body()).readUInt32BE(16), 180);
  }
  console.log('pages, icons and manifests ok');

  // No signal at all: every icon still opens, and games with bots can be played to the end
  await c.setOffline(true); server.closeAllConnections();
  for (const [i, id] of ids.entries()) {
    await p.goto(url + '?game=' + id); A.equal(await p.textContent('.hero h1'), names[i]); A.equal(await p.locator('.sign').count(), 1); await shot('solo-' + id);
    A((await p.getAttribute('link[rel=manifest]', 'href')).includes(id));
    await p.click('#create'); await p.waitForSelector('#lobby:not([hidden])'); A.equal(await p.evaluate(() => room.game), id);
    await p.waitForFunction(() => $('net').textContent.includes('offline')); await shot('lobby-' + id);
    if (await p.evaluate(() => !!game(room.game).noBots)) { A(await p.isDisabled('#start')); A((await p.textContent('#net')).includes('needs')); }
    else {
      while (await p.isDisabled('#start')) await p.click('#fill0');
      await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); if (await p.isVisible('#intro')) await p.click('#closeintro'); await shot('play-' + id);
      // Hand my own seat to a bot to finish the game
      await p.evaluate(() => { room.players[0].kind = 'bot'; room.players[0].level = 0; changed(); }); await p.waitForFunction(() => game(room.game).over(room.s), null, { timeout: 90000 });
    }
    await p.click('#leave'); await p.click('#leave'); await p.waitForSelector('#home:not([hidden])'); A(p.url().endsWith('?game=' + id)); console.log(id, 'offline ok');
  }
  // A signal too weak to load anything: the saved copy shows after a few seconds
  await c.setOffline(false); hang = true; const t = Date.now(); await p.goto(url); A.equal(await p.locator('.sign').count(), ids.length); console.log('weak signal ok,', Date.now() - t, 'ms'); hang = false;
  A.deepEqual(errs, []); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
